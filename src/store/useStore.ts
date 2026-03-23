import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Doctor,
  Patient,
  SymptomCheck,
  ChatMessage,
  HealthTip,
  Report,
  Prescription,
  AnalyzedReport,
  Vital
} from "../types";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { doc, setDoc, updateDoc } from "firebase/firestore";

interface AppState {
  doctor: Doctor | null;
  patients: Patient[];
  activePatientId: string | null;
  symptomHistory: SymptomCheck[];
  chatHistory: ChatMessage[];
  healthTips: HealthTip[];
  reports: Report[];
  prescriptions: Prescription[];
  analyzedReports: AnalyzedReport[];
  vitals: Vital[];
  isAuthReady: boolean;
  setAuthReady: (ready: boolean) => void;
  login: (doctor: Doctor) => void;
  logout: () => void;
  setPatients: (patients: Patient[]) => void;
  setReports: (reports: Report[]) => void;
  setPrescriptions: (prescriptions: Prescription[]) => void;
  setAnalyzedReports: (analyzedReports: AnalyzedReport[]) => void;
  setSymptomHistory: (history: SymptomCheck[]) => void;
  setVitals: (vitals: Vital[]) => void;
  addPatient: (patient: Patient) => Promise<void>;
  updatePatient: (id: string, updates: Partial<Patient>) => Promise<void>;
  setActivePatient: (id: string | null) => void;
  addSymptomCheck: (check: SymptomCheck) => Promise<void>;
  addChatMessage: (message: ChatMessage) => void;
  clearChatHistory: () => void;
  addHealthTip: (tip: HealthTip) => void;
  addReport: (report: Report) => Promise<void>;
  addPrescription: (prescription: Prescription) => Promise<void>;
  addAnalyzedReport: (report: AnalyzedReport) => Promise<void>;
  addVital: (vital: Vital) => Promise<void>;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      doctor: null,
      patients: [],
      activePatientId: null,
      symptomHistory: [],
      chatHistory: [],
      healthTips: [],
      reports: [],
      prescriptions: [],
      analyzedReports: [],
      vitals: [],
      isAuthReady: false,
      setAuthReady: (ready) => set({ isAuthReady: ready }),
      login: (doctor) => set({ doctor }),
      logout: () =>
        set({
          doctor: null,
          activePatientId: null,
          symptomHistory: [],
          chatHistory: [],
          healthTips: [],
          reports: [],
          prescriptions: [],
          analyzedReports: [],
          vitals: [],
          patients: [],
        }),
      setPatients: (patients) => set({ patients }),
      setReports: (reports) => set({ reports }),
      setPrescriptions: (prescriptions) => set({ prescriptions }),
      setAnalyzedReports: (analyzedReports) => set({ analyzedReports }),
      setSymptomHistory: (symptomHistory) => set({ symptomHistory }),
      setVitals: (vitals) => set({ vitals }),
      addPatient: async (patient) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newPatient = { ...patient, doctorId };
        set((state) => ({ patients: [...state.patients, newPatient] }));
        
        try {
          await setDoc(doc(db, "patients", newPatient.id), newPatient);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "patients");
        }
      },
      updatePatient: async (id, updates) => {
        set((state) => ({
          patients: state.patients.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        }));
        
        try {
          await updateDoc(doc(db, "patients", id), updates);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, "patients");
        }
      },
      setActivePatient: (id) => set({ activePatientId: id }),
      addSymptomCheck: async (check) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newCheck = { ...check, doctorId };
        set((state) => ({ symptomHistory: [newCheck, ...state.symptomHistory] }));
        
        try {
          await setDoc(doc(db, "symptomChecks", newCheck.id), newCheck);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "symptomChecks");
        }
      },
      addChatMessage: (message) =>
        set((state) => ({ chatHistory: [...state.chatHistory, message] })),
      clearChatHistory: () => set({ chatHistory: [] }),
      addHealthTip: (tip) =>
        set((state) => ({ healthTips: [tip, ...state.healthTips] })),
      addReport: async (report) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newReport = { ...report, doctorId };
        set((state) => ({ reports: [newReport, ...state.reports] }));
        
        try {
          await setDoc(doc(db, "reports", newReport.id), newReport);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "reports");
        }
      },
      addPrescription: async (prescription) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newPrescription = { ...prescription, doctorId };
        set((state) => ({ prescriptions: [newPrescription, ...state.prescriptions] }));
        
        try {
          await setDoc(doc(db, "prescriptions", newPrescription.id), newPrescription);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "prescriptions");
        }
      },
      addAnalyzedReport: async (report) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newReport = { ...report, doctorId };
        set((state) => ({ analyzedReports: [newReport, ...state.analyzedReports] }));
        
        try {
          const reportPayload: Report = {
            id: report.id,
            patientId: report.patientId,
            doctorId: doctorId,
            date: report.uploadDate,
            diagnosis: "AI_ANALYSIS",
            content: JSON.stringify({
              fileName: report.fileName,
              extractedData: report.extractedData,
              summary: report.summary,
              insights: report.insights,
              recommendations: report.recommendations
            })
          };
          await setDoc(doc(db, "reports", report.id), reportPayload);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "reports");
        }
      },
      addVital: async (vital) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newVital = { ...vital, doctorId };
        set((state) => ({ vitals: [newVital, ...state.vitals] }));
        
        try {
          await setDoc(doc(db, "patients", newVital.patientId, "vitals", newVital.id), newVital);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "vitals");
        }
      },
    }),
    {
      name: "medisense-doctor-storage",
      partialize: (state) => ({
        doctor: state.doctor,
        chatHistory: state.chatHistory,
        healthTips: state.healthTips,
      }), // Only persist these locally, others come from Firestore
    },
  ),
);
