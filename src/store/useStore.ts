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
  Vital,
  Visit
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
  visits: Visit[];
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
  setVisits: (visits: Visit[]) => void;
  addPatient: (patient: Patient) => Promise<void>;
  updatePatient: (id: string, updates: Partial<Patient>) => Promise<void>;
  deletePatient: (id: string) => Promise<void>;
  setActivePatient: (id: string | null) => void;
  addSymptomCheck: (check: SymptomCheck) => Promise<void>;
  addChatMessage: (message: ChatMessage) => void;
  clearChatHistory: () => void;
  addHealthTip: (tip: HealthTip) => void;
  addReport: (report: Report) => Promise<void>;
  addPrescription: (prescription: Prescription) => Promise<void>;
  updatePrescription: (id: string, updates: Partial<Prescription>) => Promise<void>;
  deletePrescription: (id: string, patientId: string) => Promise<void>;
  addAnalyzedReport: (report: AnalyzedReport) => Promise<void>;
  addVital: (vital: Vital) => Promise<void>;
  addVisit: (visit: Visit) => Promise<void>;
  deleteVisit: (id: string) => Promise<void>;
  deleteReport: (id: string, patientId: string) => Promise<void>;
  deleteAnalyzedReport: (id: string, patientId: string) => Promise<void>;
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
      visits: [],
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
          visits: [],
          patients: [],
        }),
      setPatients: (patients) => set({ patients }),
      setReports: (reports) => set({ reports }),
      setPrescriptions: (prescriptions) => set({ prescriptions }),
      setAnalyzedReports: (analyzedReports) => set({ analyzedReports }),
      setSymptomHistory: (symptomHistory) => set({ symptomHistory }),
      setVitals: (vitals) => set({ vitals }),
      setVisits: (visits) => set({ visits }),
      addPatient: async (patient) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) throw new Error("Not logged in. Please log in first.");
        
        const newPatient = { ...patient, doctorId };
        
        try {
          await setDoc(doc(db, "patients", newPatient.id), newPatient);
          // Only update local state if it's not already there (onSnapshot will also handle this)
          set((state) => {
            if (state.patients.find(p => p.id === newPatient.id)) return state;
            return { patients: [...state.patients, newPatient] };
          });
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
      deletePatient: async (id) => {
        try {
          const { deleteDoc } = await import("firebase/firestore");
          await deleteDoc(doc(db, "patients", id));
          // Local state will be updated by onSnapshot in App.tsx
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, "patients");
        }
      },
      setActivePatient: (id) => set({ activePatientId: id }),
      addSymptomCheck: async (check) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newCheck = { ...check, doctorId };
        set((state) => {
          if (state.symptomHistory.find(s => s.id === newCheck.id)) return state;
          return { symptomHistory: [newCheck, ...state.symptomHistory] };
        });
        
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
        
        try {
          // Save to top-level reports
          await setDoc(doc(db, "reports", newReport.id), newReport);
          // Save to nested patient reports
          await setDoc(doc(db, "patients", newReport.patientId, "reports", newReport.id), newReport);
          
          // Update local state after successful save
          set((state) => {
            if (state.reports.find(r => r.id === newReport.id)) return state;
            return { reports: [newReport, ...state.reports] };
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "reports");
        }
      },
      addPrescription: async (prescription) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newPrescription = { ...prescription, doctorId };
        
        try {
          // Save to top-level for legacy
          await setDoc(doc(db, "prescriptions", newPrescription.id), newPrescription);
          // Save to nested patient prescriptions
          await setDoc(doc(db, "patients", newPrescription.patientId, "prescriptions", newPrescription.id), newPrescription);
          
          // Update local state after successful save
          set((state) => {
            if (state.prescriptions.find(p => p.id === newPrescription.id)) return state;
            return { prescriptions: [newPrescription, ...state.prescriptions] };
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "prescriptions");
        }
      },
      updatePrescription: async (id, updates) => {
        const current = get().prescriptions.find(p => p.id === id);
        if (!current) return;

        set((state) => ({
          prescriptions: state.prescriptions.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        }));
        
        try {
          // Update top-level
          await updateDoc(doc(db, "prescriptions", id), updates);
          // Update nested
          await updateDoc(doc(db, "patients", current.patientId, "prescriptions", id), updates);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, "prescriptions");
        }
      },
      deletePrescription: async (id, patientId) => {
        set((state) => ({
          prescriptions: state.prescriptions.filter((p) => p.id !== id),
        }));
        
        try {
          const { deleteDoc } = await import("firebase/firestore");
          await deleteDoc(doc(db, "prescriptions", id));
          await deleteDoc(doc(db, "patients", patientId, "prescriptions", id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, "prescriptions");
        }
      },
      addAnalyzedReport: async (report) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newReport = { ...report, doctorId };
        
        try {
          // Save to top-level reports (using reports collection but with specific payload)
          const reportPayload: Report = {
            id: report.id,
            patientId: report.patientId,
            doctorId: doctorId,
            date: report.uploadDate,
            diagnosis: "AI_ANALYSIS",
            content: JSON.stringify({
              fileName: report.fileName,
              patientId: report.patientId, // Include inside for extra robustness
              extractedData: report.extractedData,
              summary: report.summary,
              insights: report.insights,
              recommendations: report.recommendations
            })
          };
          await setDoc(doc(db, "reports", report.id), reportPayload);
          // Save to nested patient analyzedReports
          await setDoc(doc(db, "patients", report.patientId, "analyzedReports", report.id), newReport);
          
          // Update local state after successful save
          set((state) => {
            if (state.analyzedReports.find(r => r.id === newReport.id)) return state;
            return { analyzedReports: [newReport, ...state.analyzedReports] };
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "reports");
        }
      },
      addVital: async (vital) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;
        
        const newVital = { ...vital, doctorId };
        set((state) => {
          if (state.vitals.find(v => v.id === newVital.id)) return state;
          return { vitals: [newVital, ...state.vitals] };
        });
        
        try {
          await setDoc(doc(db, "patients", newVital.patientId, "vitals", newVital.id), newVital);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "vitals");
        }
      },
      addVisit: async (visit) => {
        const doctorId = get().doctor?.id;
        if (!doctorId) return;

        const newVisit = { ...visit, doctorId };
        set((state) => {
          if (state.visits.find(v => v.id === newVisit.id)) return state;
          return { visits: [newVisit, ...state.visits] };
        });

        try {
          // Save to top-level visits collection
          await setDoc(doc(db, "visits", newVisit.id), newVisit);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "visits");
        }
      },
      deleteVisit: async (id) => {
        set((state) => ({
          visits: state.visits.filter((v) => v.id !== id),
        }));
        
        try {
          const { deleteDoc } = await import("firebase/firestore");
          await deleteDoc(doc(db, "visits", id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, "visits");
        }
      },
      deleteReport: async (id, patientId) => {
        set((state) => ({
          reports: state.reports.filter((r) => r.id !== id),
        }));
        
        try {
          const { deleteDoc } = await import("firebase/firestore");
          await deleteDoc(doc(db, "reports", id));
          await deleteDoc(doc(db, "patients", patientId, "reports", id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, "reports");
        }
      },
      deleteAnalyzedReport: async (id, patientId) => {
        set((state) => ({
          analyzedReports: state.analyzedReports.filter((r) => r.id !== id),
        }));
        
        try {
          const { deleteDoc } = await import("firebase/firestore");
          // Deleting from both places
          await deleteDoc(doc(db, "reports", id));
          await deleteDoc(doc(db, "patients", patientId, "analyzedReports", id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, "reports");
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
