export interface Doctor {
  id: string;
  name: string;
  email?: string;
  specialty?: string;
  role: 'admin' | 'doctor';
  status: 'pending' | 'approved';
}

export interface Patient {
  id: string;
  doctorId?: string;
  name: string;
  age: number;
  gender: string;
  mrn: string;
  chiefComplaints?: string;
  medicalHistory?: string;
  allergies?: string;
}

export interface PredictionResult {
  disease: string;
  explanation: string;
  precautions: string[];
  urgencyLevel: "Low" | "Moderate" | "High" | "Critical";
  doctorRecommendation: string;
}

export interface SymptomCheck {
  id: string;
  patientId: string;
  doctorId?: string;
  date: string;
  symptoms: string;
  predictions: PredictionResult[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
}

export interface HealthTip {
  id: string;
  date: string;
  tip: string;
}

export interface Report {
  id: string;
  patientId: string;
  doctorId?: string;
  date: string;
  content: string;
  diagnosis: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId?: string;
  date: string;
  medications: string[];
  instructions: string;
  diagnosis?: string;
}
export interface AnalyzedReport {
  id: string;
  patientId: string;
  doctorId?: string;
  fileName: string;
  uploadDate: string;
  extractedData: {
    testNames: string[];
    results: Record<string, string>;
    referenceRanges: Record<string, string>;
    abnormalValues: string[];
  };
  summary: string;
  insights: string;
  recommendations: string;
}
