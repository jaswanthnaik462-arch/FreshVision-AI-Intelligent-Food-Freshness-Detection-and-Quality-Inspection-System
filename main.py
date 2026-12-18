import os
import uuid
import shutil
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from database import init_db, get_db, User, Inspection
from auth import get_password_hash, verify_password, create_access_token, get_current_user
from ai_model import FreshVisionPredictor, PRODUCE_CATEGORIES
from reports import generate_inspection_pdf, generate_inspections_csv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(title="FreshVision AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

init_db()
predictor = FreshVisionPredictor(weights_path=os.path.join(BASE_DIR, "weights", "efficientnet_b0_freshvision.pth"))


# --- Pydantic Schemas ---
class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


# --- Auth Endpoints ---
@app.post("/api/auth/register", response_model=TokenResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        hashed_password=get_password_hash(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.email})
    return {
        "access_token": token,
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
    }


@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    token = create_access_token({"sub": user.email})
    return {
        "access_token": token,
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
    }


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "created_at": current_user.created_at.isoformat(),
    }


# --- AI Prediction Endpoint ---
@app.post("/api/predict")
async def predict_freshness(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a valid image file.")

    uid = uuid.uuid4().hex[:10].upper()
    ext = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    orig_filename = f"{uid}_orig{ext}"
    heatmap_filename = f"{uid}_heatmap.png"
    overlay_filename = f"{uid}_overlay.png"

    orig_path = os.path.join(UPLOAD_DIR, orig_filename)
    heatmap_path = os.path.join(UPLOAD_DIR, heatmap_filename)
    overlay_path = os.path.join(UPLOAD_DIR, overlay_filename)

    with open(orig_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    result = predictor.predict(orig_path, heatmap_path, overlay_path)

    inspection = Inspection(
        inspection_code=f"FV-{uid}",
        user_id=current_user.id,
        produce_name=result["produce_name"],
        freshness=result["freshness"],
        confidence=result["confidence"],
        explanation=result["explanation"],
        original_image_path=f"/uploads/{orig_filename}",
        heatmap_image_path=f"/uploads/{heatmap_filename}",
        overlay_image_path=f"/uploads/{overlay_filename}",
        created_at=datetime.utcnow(),
    )
    db.add(inspection)
    db.commit()
    db.refresh(inspection)

    return {
        "id": inspection.id,
        "inspection_code": inspection.inspection_code,
        "produce_name": inspection.produce_name,
        "freshness": inspection.freshness,
        "confidence": inspection.confidence,
        "explanation": inspection.explanation,
        "original_image_url": inspection.original_image_path,
        "heatmap_image_url": inspection.heatmap_image_path,
        "overlay_image_url": inspection.overlay_image_path,
        "created_at": inspection.created_at.isoformat(),
    }


# --- Dashboard Analytics ---
@app.get("/api/dashboard")
def get_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    inspections = (
        db.query(Inspection)
        .filter(Inspection.user_id == current_user.id)
        .order_by(Inspection.created_at.desc())
        .all()
    )
    total = len(inspections)
    fresh_count = sum(1 for i in inspections if i.freshness == "Fresh")
    rotten_count = total - fresh_count
    freshness_pct = round((fresh_count / total) * 100, 1) if total > 0 else 0.0

    produce_counts = {}
    for item in inspections:
        produce_counts[item.produce_name] = produce_counts.get(item.produce_name, 0) + 1

    produce_distribution = [{"name": k, "count": v} for k, v in sorted(produce_counts.items(), key=lambda x: -x[1])]
    fresh_vs_rotten = [
        {"name": "Fresh", "value": fresh_count},
        {"name": "Rotten", "value": rotten_count},
    ]

    recent = [
        {
            "id": i.id,
            "inspection_code": i.inspection_code,
            "produce_name": i.produce_name,
            "freshness": i.freshness,
            "confidence": i.confidence,
            "original_image_url": i.original_image_path,
            "created_at": i.created_at.isoformat(),
        }
        for i in inspections[:6]
    ]

    return {
        "total_inspected": total,
        "total_fresh": fresh_count,
        "total_rotten": rotten_count,
        "freshness_percentage": freshness_pct,
        "fresh_vs_rotten": fresh_vs_rotten,
        "produce_distribution": produce_distribution,
        "recent_inspections": recent,
    }


# --- Inspection History ---
@app.get("/api/inspections")
def list_inspections(
    search: Optional[str] = Query(None),
    freshness: Optional[str] = Query(None),
    sort_by: str = Query("date_desc"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Inspection).filter(Inspection.user_id == current_user.id)

    if freshness and freshness in ("Fresh", "Rotten"):
        query = query.filter(Inspection.freshness == freshness)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Inspection.produce_name.ilike(term)) | (Inspection.inspection_code.ilike(term))
        )

    if sort_by == "date_asc":
        query = query.order_by(Inspection.created_at.asc())
    elif sort_by == "confidence_desc":
        query = query.order_by(Inspection.confidence.desc())
    elif sort_by == "confidence_asc":
        query = query.order_by(Inspection.confidence.asc())
    else:
        query = query.order_by(Inspection.created_at.desc())

    items = query.all()
    return [
        {
            "id": i.id,
            "inspection_code": i.inspection_code,
            "produce_name": i.produce_name,
            "freshness": i.freshness,
            "confidence": i.confidence,
            "explanation": i.explanation,
            "original_image_url": i.original_image_path,
            "heatmap_image_url": i.heatmap_image_path,
            "overlay_image_url": i.overlay_image_path,
            "created_at": i.created_at.isoformat(),
        }
        for i in items
    ]


@app.delete("/api/inspections/{inspection_id}")
def delete_inspection(
    inspection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(Inspection)
        .filter(Inspection.id == inspection_id, Inspection.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")
    db.delete(item)
    db.commit()
    return {"message": "Inspection deleted"}


# --- Reports (PDF & CSV) ---
@app.get("/api/reports/{inspection_id}/pdf")
def download_pdf_report(
    inspection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(Inspection)
        .filter(Inspection.id == inspection_id, Inspection.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")

    pdf_bytes = generate_inspection_pdf(item, BASE_DIR)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={item.inspection_code}_report.pdf"},
    )


@app.get("/api/reports/{inspection_id}/csv")
def download_single_csv(
    inspection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(Inspection)
        .filter(Inspection.id == inspection_id, Inspection.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")

    csv_data = generate_inspections_csv([item])
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={item.inspection_code}_report.csv"},
    )


@app.get("/api/reports/export/csv")
def export_all_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(Inspection)
        .filter(Inspection.user_id == current_user.id)
        .order_by(Inspection.created_at.desc())
        .all()
    )
    csv_data = generate_inspections_csv(items)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=freshvision_inspection_history.csv"},
    )


@app.get("/api/model-info")
def get_model_info():
    return {
        "model_name": "EfficientNet-B0 (Transfer Learning)",
        "framework": "PyTorch",
        "explainability": "Grad-CAM (Gradient-weighted Class Activation Mapping)",
        "input_resolution": "224 x 224 RGB",
        "supported_categories": PRODUCE_CATEGORIES,
        "fine_tuned_weights_loaded": predictor.weights_loaded,
    }
