# MediSense: Comprehensive Project & Feature Documentation

This document serves as an exhaustive breakdown of the **MediSense** project. It details the architecture, technologies, database schemas, and a comprehensive list of every single feature and functionality available in the application.

---

## 1. System Architecture & Tech Stack

### Frontend Architecture
- **Framework**: React 18 (TypeScript)
- **Build System**: Vite (for fast HMR and optimized production builds)
- **Styling**: Tailwind CSS (used for responsive, modern, and highly customizable UI, utilizing an Emerald/Teal medical theme).
- **Icons**: Lucide-React (industry-standard, clean vector icons).
- **Charts**: Recharts (for plotting medical vitals over time).
- **PDF Generation**: `jsPDF` and `jspdf-autotable` (client-side generation of clinical dossiers and lab reports).

### Backend & Cloud Infrastructure
- **Platform**: Firebase (Serverless)
- **Authentication**: Firebase Auth (handles secure physician logins).
- **Database**: Cloud Firestore (NoSQL database).
- **Real-time Sync**: Uses Firestore `onSnapshot` listeners to sync data instantly across all devices. If a doctor updates a record on a mobile device, it instantly appears on their desktop dashboard.

### Artificial Intelligence Integration
- **Engine**: Google Gemini AI API (`@google/genai`).
- **Implementation**: API keys are securely managed via environment variables (`VITE_GEMINI_API_KEY` for local, `GEMINI_API_KEY` for Vercel).
- **Usage**: Heavily integrated into the system for generative tasks (Differential Diagnosis, SOAP Note generation, Prescription formulation, and Lab Report Analysis).

### State Management
- **Library**: Zustand
- **Global Store (`useStore.ts`)**: Manages the state of the active doctor, all patients, visits, reports, prescriptions, and vitals.
- **Persistence**: Zustand middleware is used to persist certain non-sensitive settings (like theme or UI preferences) to local storage.

---

## 2. User Roles & Access Control

1. **Doctor / Practitioner**: The primary user. Can add patients, conduct visits, run AI symptom checks, analyze reports, and generate prescriptions.
2. **Admin**: Specific hardcoded emails (e.g., `gurjotgagan@gmail.com`, `mayankjaiswal543@gmail.com`) are automatically elevated to Admin status to manage the platform and approve other doctors.
3. **Patient (Read-Only Portal)**: Patients can log in using their **MRN** and **Contact Number** to view their generated prescriptions and clinical summaries without being able to edit anything.

---

## 3. Exhaustive Feature Breakdown by Module

### 3.1. Authentication & Onboarding
- **Secure Login**: Doctors log in securely.
- **Auto-Approval**: New doctors are automatically provisioned with a default "General Practice" profile in Firestore.
- **Protected Routes**: React Router strictly prevents unauthenticated users from accessing clinical dashboard URLs.

### 3.2. Dashboard (`/dashboard`)
- **Metric Overview**: Displays quick statistics (Total Patients, Recent Visits, Pending Reports).
- **Recent Activity Feed**: A real-time timeline showing the latest patients registered or reports analyzed.
- **AI Health Tips**: Gemini generates daily contextual health tips or clinical reminders for the physician upon logging in.

### 3.3. Patient Management (`/patients`)
- **Registration**: Capture Demographics (Name, Age, Gender), Contact info, and MRN (Medical Record Number).
- **Duplicate Prevention Engine**: 
  - Validates against existing MRNs.
  - Validates against existing Name + Contact Number combinations.
  - Generates deterministic Firestore IDs (`patient-{MRN}`) to physically prevent database duplication if network race conditions occur.
- **Search & Filter**: Real-time filtering of the patient list by Name or MRN.
- **Manual Cleanup**: Doctors can securely delete duplicate or erroneous patient records (with a confirmation safeguard).

### 3.4. Comprehensive Patient Profile (`/patients/:id`)
This is the core hub for treating an individual patient.
- **Editable Demographics**: Quickly update Chief Complaints, Medical History, and Allergies.
- **Vitals Tracking**: 
  - Input Blood Pressure (Systolic/Diastolic), Heart Rate, Temperature, SpO2, Blood Sugar, and Weight.
  - **Visualizations**: Plots historical vitals on dynamic line charts (via Recharts) to identify trends.
- **Clinical History / Visit Timeline**: A chronological feed of every visit, symptom check, and diagnosis.
- **Clinical PDF Dossier Export**: 
  - Generates a multi-page PDF summarizing the patient's demographics, current vitals, historical visits, AI SOAP notes, and active prescriptions.
  - Includes a formalized header, professional layouts, and a digital signature block for the doctor.

### 3.5. AI Symptom Checker & Diagnosis Engine
*This is the most advanced clinical feature of MediSense.*
- **Input Modality**: Doctors input free-text symptoms, chief complaints, and patient context.
- **AI Processing**: Gemini processes the data and returns a highly structured JSON response containing:
  1. **Differential Diagnosis**: A ranked list of possible conditions, each with a calculated likelihood percentage and clinical reasoning.
  2. **SOAP Note Generation**: Automatically drafts:
     - **S**ubjective: Patient's reported symptoms.
     - **O**bjective: Observable clinical signs.
     - **A**ssessment: The AI's medical assessment.
     - **P**lan: Recommended next steps.
  3. **Red Flags**: Highlights critical, life-threatening symptoms requiring immediate emergency care.
  4. **Recommended Questions**: Suggests follow-up questions for the doctor to ask the patient to narrow down the diagnosis.
  5. **Triage & Referral**: Calculates a "Risk Score" (out of 100). If the score is high, it automatically triggers a recommendation to refer the patient to a specific specialist (e.g., Cardiology, Neurology).

### 3.6. Medical Report Analyzer (Lab Reports)
- **Multi-format Upload**: Supports uploading PDF, DOC, DOCX, and TXT files containing lab results or clinical discharge summaries.
- **Text Extraction**: Parses the raw text from the documents.
- **AI Data Structuring**: Gemini analyzes the text to identify and extract:
  - Abnormal biomarkers (e.g., "High Cholesterol").
  - A layman's summary of the report.
  - Clinical insights for the doctor.
  - Recommended next steps.
- **Report Archiving**: Saves the AI-analyzed report to Firestore, linking it permanently to the specific patient's profile.

### 3.7. Intelligent Prescription Management
- **AI Suggestion**: Based on the finalized diagnosis and patient allergies, the AI suggests a complete medication regimen.
- **Medication Structuring**: Standardizes data into Generic Name, Dosage (e.g., "500mg"), Frequency (e.g., "BD/Twice a day"), and Duration (e.g., "5 days").
- **Editable UI**: Doctors can manually edit the AI suggestions, add new drugs, or remove them before saving.
- **PDF Rx Generation**: Creates a beautiful, printable Prescription Pad PDF, containing the patient's details, the confirmed diagnosis, the medication table, patient instructions, and the doctor's registration number/signature.

### 3.8. Visit Architecture
- Unlike simple note-taking apps, MediSense uses a "Visit-Based" architecture. 
- A single "Visit" object ties together: The Date, the Vitals taken on that day, the Symptom Check run on that day, the SOAP note generated, and the Prescription issued. This maintains perfect longitudinal academic records.

### 3.9. Admin Panel (`/admin`)
- Accessible only to authorized system administrators.
- Allows admins to view all registered doctors on the platform.
- Provides capabilities to approve new doctor registrations, ensuring only verified medical professionals can access the AI diagnostic tools.

---

## 4. Database Schema (Firestore Collections)

1. **`doctors`**: `{ id, name, email, specialty, role, status }`
2. **`patients`**: `{ id, name, age, gender, mrn, contact, doctorId, chiefComplaints, medicalHistory, allergies }`
3. **`visits`**: `{ id, patientId, doctorId, date, diagnosis, riskScore, severity, clinicalSummary, soapNote, redFlags, suggestedInvestigations, prescriptionSuggestions }`
4. **`vitals`** (Sub-collection of patient): `{ id, patientId, doctorId, date, bp, hr, temp, spo2, bloodSugar, weight }`
5. **`prescriptions`**: `{ id, patientId, doctorId, date, medications: [], instructions, diagnosis }`
6. **`reports`** (and `analyzedReports`): `{ id, patientId, doctorId, date/uploadDate, content/extractedData, diagnosis, fileName, summary, insights, recommendations }`

---

## 5. Security & Error Handling

- **Error Catching System**: A unified `handleFirestoreError` utility catches all database permissions, quota, and network errors, displaying user-friendly toast notifications instead of crashing the app.
- **AI Resilience**: If the Gemini API experiences rate limits (429 errors), the app gracefully notifies the user to wait rather than freezing. Fallback mechanisms check alternative environment variables to ensure the API key is always found.
- **Firestore Security Rules**: Rules are deployed to ensure doctors can only read/write patient data associated with their specific `doctorId`.

---

## Summary
MediSense is not just a UI; it is a complete, production-ready **Clinical Decision Support System (CDSS)**. It handles the entire lifecycle of a patient visit—from the front desk (registration), to the triage nurse (vitals), to the physician's desk (AI diagnosis, SOAP notes, prescriptions), and finally to the archives (Report PDF generation and historical charting).
