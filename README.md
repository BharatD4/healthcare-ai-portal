# 🏥 MediAI — AI-Powered Hospital Management & Symptom Checker Portal

🔗 **Live Website:** https://healthcare-ai-portal-g9rrw6mzs-bharatd4s-projects.vercel.app  
⚙️ **Backend API:** https://healthcare-ai-portal-3cyv.onrender.com

A full-stack **MERN (MongoDB, Express.js, React, Node.js)** healthcare platform featuring an **AI Symptom Analyzer**, **Smart Doctor Recommendation & Appointment Booking**, **Role-Based Authentication (Patient & Doctor)**, **Doctor Dashboard**, and **Digital PDF Prescription Generation**.

## 📸 Live Demo Preview

![MediAI Live Demo](./docs/demo.png)

---

## ✨ Key Features

- **🤖 AI Symptom Analyzer:** Patients describe their symptoms in plain English and receive instant triage guidance—including recommended specialist, urgency level (`Low`, `Medium`, `High`), possible causes, and self-care tips (powered by Google Gemini API with a smart clinical-triage fallback).
- **🩺 Smart Doctor Directory & Booking:** Automatically filters doctors by the AI-recommended specialty and allows patients to book available time slots.
- **🔐 Role-Based Authentication:** Secure Signup/Login for **Patients** and **Doctors** with SHA-256 password hashing.
- **👨‍⚕️ Doctor Dashboard:** Doctors can view their patient queue, inspect reported symptoms, and issue digital prescriptions.
- **📄 Digital PDF Prescription:** Patients and doctors can generate and download/print clean, formatted medical prescriptions as PDFs.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, Lucide Icons, Custom CSS |
| **Backend** | Node.js, Express.js, Crypto (Auth) |
| **Database** | MongoDB (Mongoose) with Zero-Config In-Memory Fallback |
| **AI Engine** | Google Gemini 2.0 Flash API |
| **Deployment** | Vercel (Frontend) + Render (Backend) |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    U[Patient / Doctor Browser] -->|React + Vite| FE[Frontend UI]
    FE -->|REST API| BE[Express.js Backend]
    BE -->|Symptom Triage| AI[Google Gemini API]
    BE -->|Appointments & Users| DB[(MongoDB / In-Memory)]
```

---

## 🚀 Local Setup

### 1. Clone the Repository
```bash
git clone https://github.com/BharatD4/healthcare-ai-portal.git
cd healthcare-ai-portal
```

### 2. Start the Backend
```bash
cd backend
npm install
# Optional: create .env with MONGO_URI and GEMINI_API_KEY
node server.js
```
Backend runs on `http://localhost:5000`.

### 3. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 🔑 Demo Credentials

- **Patient Account:** `patient@demo.com` / `123456`
- **Doctor Account:** `doctor@demo.com` / `123456`

---

## 🌐 Production Deployment

- **Backend (Render):** Root Directory `backend` | Build: `npm install` | Start: `node server.js`
- **Frontend (Vercel):** Root Directory `frontend` | Env: `VITE_API_URL=<your-render-url>`
