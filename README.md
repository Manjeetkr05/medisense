<div align="center">

<img src="https://img.shields.io/badge/MediSense-Pro-teal?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIj48cGF0aCBkPSJNOSAxMmgyIG0yIDBoMk05IDE2aDZNNSA4aDEuNWExIDEgMCAwIDEgMSAxdjRhMSAxIDAgMCAxLTEgMUg1bS0yIDBhMiAyIDAgMCAwIDIgMmgxNGEyIDIgMCAwIDAgMi0yVjhhMiAyIDAgMCAwLTItMkg1YTIgMiAwIDAgMC0yIDJ2OHoiLz48L3N2Zz4=" alt="MediSense Pro" />

# MediSense Pro

### AI-Powered Clinical Decision Support for Indian Healthcare Professionals

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-manjeetfinalproject-orange?style=flat-square)](https://manjeetfinalproject.web.app)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/medisense-pro&env=GEMINI_API_KEY&envDescription=Google%20Gemini%20API%20key%20from%20aistudio.google.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![Firebase](https://img.shields.io/badge/Firebase-12-FFCA28?style=flat-square&logo=firebase)](https://firebase.google.com)
[![Gemini](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4?style=flat-square&logo=google)](https://ai.google.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![SDG 3](https://img.shields.io/badge/UN_SDG-3_Good_Health-4C9F38?style=flat-square)](https://sdgs.un.org/goals/goal3)

> Built for **SDG 3: Good Health and Well-Being** — empowering doctors across India with AI-driven clinical intelligence.

</div>

---

## 🩺 Overview

**MediSense Pro** is a full-stack clinical decision support platform designed specifically for Indian healthcare professionals. It combines Google's Gemini AI with Firebase's real-time infrastructure to deliver evidence-based differential diagnosis, patient management, and AI-assisted documentation — all within a secure, HIPAA-aware architecture.

The system is built for clinicians in resource-constrained environments, where swift, evidence-based decisions can be the difference between life and death.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🧠 **AI Differential Diagnosis** | Symptom analysis using Gemini 2.5 Flash with urgency classification (Low → Critical) and specialist referral suggestions |
| 👥 **Patient Management** | Full patient roster — add, update, track history, filter by demographics |
| 📋 **Clinical Reports** | SOAP-format AI-generated medical reports tailored for Indian healthcare context |
| 💊 **AI Prescriptions** | Evidence-based prescription suggestions using generic drug names from Indian formulary |
| 💬 **Clinical Chatbot** | Persistent AI assistant scoped to medical queries, with session-aware chat history |
| 📊 **Analytics Dashboard** | Visual health trends, diagnosis patterns, and patient stats via Recharts |
| 🔒 **Role-Based Access** | Admin and Doctor roles, Firestore security rules, Firebase Auth (Email + Google OAuth) |
| 🖨️ **Print-Ready Prescriptions** | One-click prescription print with proper medical formatting |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    MediSense Pro                        │
│                  (React 19 + Vite 6)                    │
└──────────────┬──────────────────────────────────────────┘
               │
       ┌───────┴────────┐
       ▼                ▼
┌─────────────┐  ┌──────────────┐
│  Firebase   │  │  Gemini AI   │
│  Auth       │  │  2.5 Flash   │
│  Firestore  │  │  (Google)    │
│  Hosting    │  └──────────────┘
└─────────────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript 5.8 |
| **Routing** | React Router v7 |
| **Styling** | Tailwind CSS v4, Framer Motion |
| **State** | Zustand (with persistence) |
| **AI** | Google Gemini 2.5 Flash (`@google/genai`) |
| **Backend** | Firebase Auth, Firestore (real-time), Firebase Hosting |
| **Charts** | Recharts |
| **Build** | Vite 6 (ESNext, code-split chunking) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Firebase project](https://console.firebase.google.com)
- A [Google AI Studio](https://aistudio.google.com) API key

### 1. Clone & Install

```bash
git clone https://github.com/your-username/medisense-pro.git
cd medisense-pro
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 3. Configure Firebase

Replace `firebase-applet-config.json` with your own Firebase project config:

```json
{
  "projectId": "your-project-id",
  "appId": "your-app-id",
  "apiKey": "your-api-key",
  "authDomain": "your-project.firebaseapp.com",
  "storageBucket": "your-project.firebasestorage.app",
  "messagingSenderId": "your-sender-id"
}
```

Enable **Firestore** and **Authentication** (Email/Password + Google) in your Firebase console.

### 4. Deploy Firestore Security Rules

```bash
firebase deploy --only firestore:rules --project your-project-id
```

### 5. Run Locally

```bash
npm run dev
# → http://localhost:3000
```

### 6. Deploy to Firebase Hosting

```bash
npm run build
firebase deploy --only hosting --project your-project-id
```

---

## 📂 Project Structure

```
medisense/
├── src/
│   ├── components/
│   │   ├── Layout.tsx          # Sidebar + navigation shell
│   │   └── ui/                 # Reusable components (Button, Card, Input)
│   ├── pages/
│   │   ├── Landing.tsx         # Public landing page
│   │   ├── Login.tsx           # Auth page (email + Google OAuth)
│   │   ├── Dashboard.tsx       # Main overview + health tips
│   │   ├── Patients.tsx        # Patient list management
│   │   ├── PatientProfile.tsx  # Individual patient detail + records
│   │   ├── SymptomChecker.tsx  # AI differential diagnosis
│   │   ├── Chatbot.tsx         # Clinical AI assistant
│   │   ├── History.tsx         # Past symptom checks
│   │   ├── Analytics.tsx       # Charts & statistics
│   │   ├── AdminPanel.tsx      # User management (admin only)
│   │   └── Profile.tsx         # Doctor profile settings
│   ├── lib/
│   │   └── gemini.ts           # All Gemini AI API calls
│   ├── store/
│   │   └── useStore.ts         # Zustand global state + Firestore sync
│   ├── firebase.ts             # Firebase initialization & helpers
│   ├── App.tsx                 # Routing, auth listener, protected routes
│   └── main.tsx                # React entry + error boundary
├── firestore.rules             # Firestore security rules
├── firebase.json               # Firebase Hosting + Firestore config
└── vite.config.ts
```

---

## 🔐 Security Model

- **Authentication**: Firebase Auth (Email + Google OAuth)
- **Authorization**: Role-based (admin / doctor) enforced at Firestore rules level
- **Data isolation**: Each doctor can only read/write their own patients, reports, and prescriptions
- **Admin operations**: Admin-only routes guarded both client-side and in Firestore rules
- **API keys**: Gemini key injected at build time via Vite env vars — never committed to source

---

## 🌱 SDG Alignment

MediSense Pro is built in direct support of **UN Sustainable Development Goal 3** — *Good Health and Well-Being*.

- 🏥 Supports under-resourced clinics with AI-augmented diagnostic tools
- 🇮🇳 Tuned for Indian epidemiology and drug formulary
- ⚡ Reduces time-to-diagnosis in high-volume outpatient settings
- 📚 Provides evidence-based guidance to doctors at all experience levels

---

## 📸 Screenshots

> _Add screenshots here after deployment_

| Landing | Dashboard | Symptom Checker |
|---|---|---|
| ![Landing](#) | ![Dashboard](#) | ![Symptom Checker](#) |

---

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

---

## 📄 License

[MIT](LICENSE)

---

<div align="center">
  <sub>Built with ❤️ for Indian Healthcare · Powered by Google Gemini & Firebase</sub>
</div>
