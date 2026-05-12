export interface Patient {
  id: string;
  mrn: string;
  name: string;
  age: number;
  gender: string;
  contact?: string;
  address?: string;
  bloodGroup?: string;
  medicalHistory?: string;
  doctorId: string;
  chiefComplaints?: string;
  allergies?: string;
}

export interface Vital {
  id: string;
  patientId: string;
  doctorId?: string;
  date: string;
  bp: string;
  hr: number;
  temp: number;
  spo2: number;
  bloodSugar: number;
  weight: number;
}

export interface Doctor {
  id: string;
  name: string;
  email: string;
  specialty: string;
  uid?: string;
  role?: "doctor" | "admin" | "patient";
  status?: "pending" | "approved" | "rejected";
}

export interface SymptomCheck {
  id: string;
  visitId?: string;
  patientId: string;
  doctorId: string;
  date: string;
  symptoms: string;
  prediction: PredictionResult;
  selectedDiagnosis?: string;
  severity?: "Low" | "Medium" | "High" | "Critical";
  confirmedAt?: string;
  metadata?: {
    ai_confidence: number;
    risk_score: number;
    version: string;
  };
}

export interface Visit {
  id: string;
  patientId: string;
  doctorId: string;
  patientMrn: string;
  date: string;
  symptoms: string;
  diagnosis: string;
  severity: string;
  emergencyAlert: boolean;
  clinicalSummary: string;
  riskScore: number;
  redFlags: string[];
  differentialChecklist: Differential[];
  suggestedInvestigations: Investigation[];
  soapNote: SoapNote;
  prescriptionSuggestions: PrescriptionSuggestion[];
  patientEducationNote: string;
  recommendedSpecialist?: string;
  disclaimer?: string;
  metadata: {
    ai_confidence: number;
    risk_score: number;
    version: string;
  };
}

export interface Investigation {
  test: string;
  reason: string;
  priority: string;
}

export interface Differential {
  condition: string;
  probability: string;
  supportingSymptoms: string[];
  arguingAgainst: string[];
  confirmingTest: string;
  urgency: string;
}

export interface PrescriptionSuggestion {
  genericName: string;
  dosage: string;
  frequency: string;
  duration: string;
  contraindications: string[];
}

export interface SoapNote {
  Subjective: string;
  Objective: string;
  Assessment: string;
  Plan: string;
}

export interface PredictionResult {
  emergencyAlert: boolean;
  clinicalSummary: string;
  differentialChecklist: Differential[];
  riskScore: number;
  redFlags: string[];
  suggestedInvestigations: Investigation[];
  recommendedSpecialist: string;
  soapNote: SoapNote;
  prescriptionSuggestions: PrescriptionSuggestion[];
  patientEducationNote: string;
  disclaimer: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface HealthTip {
  id: string;
  title: string;
  content: string;
  category: "diet" | "exercise" | "general" | "mental";
  date: string;
}

export interface Report {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  diagnosis: string;
  content: string;
}

export interface AnalyzedReport {
  id: string;
  patientId: string;
  doctorId: string;
  fileName: string;
  uploadDate: string;
  extractedData: {
    testNames?: string[];
    results?: Record<string, string>;
    referenceRanges?: Record<string, string>;
    extractedTests?: {
      testName: string;
      result: string;
      referenceRange: string;
      isAbnormal: boolean;
    }[];
    abnormalValues: string[];
  };
  summary: string;
  insights: string;
  recommendations: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  visitId?: string;
  date: string;
  medications: MedicationItem[];
  instructions?: string;
  diagnosis?: string;
  notes?: string;
  allergyWarning?: boolean;
}

export interface MedicationItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}
