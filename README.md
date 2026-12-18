# FreshVision AI — Produce Freshness Detection System

AI-powered fruit and vegetable freshness classification (**Fresh** vs **Rotten**) using **PyTorch EfficientNet-B0**, **OpenCV Grad-CAM** explainability, **FastAPI**, **SQLite**, **ReportLab** (PDF), **Pandas** (CSV), and a **React + Tailwind CSS + Recharts** dashboard.

## Project Structure

- `backend/` — FastAPI REST API, SQLite database, JWT authentication, EfficientNet-B0 + Grad-CAM inference, ReportLab PDF & Pandas CSV report generation.
- `frontend/` — React + Vite + Tailwind CSS + Recharts web application.
- `start_backend.ps1` / `start_frontend.ps1` — PowerShell launch scripts.

## Quick Start

1. **Prerequisites**: Install Python 3.10+ and Node.js 18+.
2. **Start Backend**:
   ```powershell
   .\start_backend.ps1
   ```
   API runs at `http://127.0.0.1:8000`.
3. **Start Frontend** (in a second terminal):
   ```powershell
   .\start_frontend.ps1
   ```
   Web app runs at `http://localhost:5173`.
