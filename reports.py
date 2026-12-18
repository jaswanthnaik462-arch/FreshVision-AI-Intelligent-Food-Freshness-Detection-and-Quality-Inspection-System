import io
import os
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage


def generate_inspection_pdf(inspection, base_dir: str) -> bytes:
    """Generate a styled PDF inspection report using ReportLab."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "FreshVisionTitle",
        parent=styles["Heading1"],
        fontSize=22,
        textColor=colors.HexColor("#14532d"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "FreshVisionSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#16a34a"),
        spaceAfter=16,
    )
    section_style = ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=colors.HexColor("#14532d"),
        spaceBefore=12,
        spaceAfter=8,
    )

    elements = []

    # Header / Branding
    elements.append(Paragraph("🌿 FreshVision AI", title_style))
    elements.append(Paragraph("AI-Powered Fruit & Vegetable Freshness Inspection Report", subtitle_style))

    # Metadata Table
    status_color = colors.HexColor("#15803d") if inspection.freshness == "Fresh" else colors.HexColor("#b91c1c")
    data = [
        ["Inspection ID", inspection.inspection_code],
        ["Date & Time (UTC)", inspection.created_at.strftime("%Y-%m-%d %H:%M:%S")],
        ["Produce Category", inspection.produce_name],
        ["Freshness Classification", inspection.freshness],
        ["Confidence Score", f"{inspection.confidence:.2f}%"],
    ]

    table = Table(data, colWidths=[2.2 * inch, 4.3 * inch])
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f0fdf4")),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#14532d")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("TEXTCOLOR", (1, 3), (1, 3), status_color),
            ("FONTNAME", (1, 3), (1, 3), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#bbf7d0")),
            ("PADDING", (0, 0), (-1, -1), 8),
        ])
    )
    elements.append(table)
    elements.append(Spacer(1, 14))

    # Explanation
    elements.append(Paragraph("Explainable AI Assessment", section_style))
    elements.append(Paragraph(inspection.explanation, styles["Normal"]))
    elements.append(Spacer(1, 16))

    # Images: Original + Grad-CAM Overlay
    elements.append(Paragraph("Visual Inspection & Grad-CAM Heatmap", section_style))
    orig_abs = os.path.join(base_dir, inspection.original_image_path.lstrip("/"))
    overlay_abs = os.path.join(base_dir, inspection.overlay_image_path.lstrip("/"))

    img_cells = []
    label_cells = []
    if os.path.exists(orig_abs):
        img_cells.append(RLImage(orig_abs, width=2.8 * inch, height=2.2 * inch))
        label_cells.append("Original Uploaded Image")
    if os.path.exists(overlay_abs):
        img_cells.append(RLImage(overlay_abs, width=2.8 * inch, height=2.2 * inch))
        label_cells.append("Grad-CAM Heatmap Overlay")

    if img_cells:
        img_table = Table([img_cells, label_cells], colWidths=[3.2 * inch] * len(img_cells))
        img_table.setStyle(
            TableStyle([
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 1), (-1, 1), 9),
                ("TEXTCOLOR", (0, 1), (-1, 1), colors.HexColor("#14532d")),
                ("TOPPADDING", (0, 1), (-1, 1), 6),
            ])
        )
        elements.append(img_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


def generate_inspections_csv(inspections: list) -> str:
    """Generate CSV report from a list of Inspection ORM objects using Pandas."""
    rows = [
        {
            "Inspection ID": item.inspection_code,
            "Date & Time (UTC)": item.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "Produce Name": item.produce_name,
            "Freshness Status": item.freshness,
            "Confidence (%)": round(item.confidence, 2),
            "Explanation": item.explanation,
        }
        for item in inspections
    ]
    df = pd.DataFrame(rows)
    return df.to_csv(index=False)
