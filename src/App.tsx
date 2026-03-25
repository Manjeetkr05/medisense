import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import PatientProfile from "./pages/PatientProfile";
import SymptomChecker from "./pages/SymptomChecker";
import Chatbot from "./pages/Chatbot";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import AdminPanel from "./pages/AdminPanel";
import Profile from "./pages/Profile";
import PatientPortal from "./pages/PatientPortal";
import SpecialistFinder from "./pages/SpecialistFinder";
import About from "./pages/About";
import { useStore } from "./store/useStore";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, onSnapshot, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { Patient, Report, Prescription, SymptomCheck, Doctor, AnalyzedReport } from "./types";

function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const { 
    setAuthReady, 
    login, 
    logout, 
    setPatients, 
    setReports, 
    setPrescriptions, 
    setAnalyzedReports,
    setSymptomHistory,
    setVisits,
    doctor
  } = useStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const doctorRef = doc(db, "doctors", user.uid);
          const doctorSnap = await getDoc(doctorRef);
          const ADMIN_EMAILS = ["gurjotgagan@gmail.com", "mayankjaiswal543@gmail.com"];
          const isAdmin = ADMIN_EMAILS.includes(user.email || "");

          if (doctorSnap.exists()) {
            const docData = doctorSnap.data() as Doctor;
            // Only auto-fix the admin account's role/status
            if (isAdmin && (docData.role !== "admin" || docData.status !== "approved")) {
              const updatedDoctor = { ...docData, role: "admin" as const, status: "approved" as const, uid: user.uid, id: user.uid };
              await updateDoc(doctorRef, { role: "admin", status: "approved" });
              login(updatedDoctor);
            } else {
              login({ ...docData, id: docData.id || user.uid });
            }
          } else {
            // Create new doctor document — all accounts are auto-approved
            const newDoctor: Doctor = {
              id: user.uid,
              name: user.displayName || "Doctor",
              email: user.email || "",
              specialty: "General Practice",
              role: isAdmin ? "admin" : "doctor",
              status: "approved",
            };
            await setDoc(doctorRef, { ...newDoctor, uid: user.uid });
            login(newDoctor);
          }
        } catch (error) {
          console.error("Error fetching/creating doctor profile:", error);
          login({
            id: user.uid,
            name: user.displayName || "Doctor",
            email: user.email || "",
            specialty: "General Practice",
            role: "doctor",
            status: "approved",
          });
        }
      } else {
        const currentDoctor = useStore.getState().doctor;
        if (currentDoctor?.role !== "patient") {
          logout();
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [login, logout, setAuthReady]);

  useEffect(() => {
    if (!doctor?.id) return;

    let unsubscribePatients = () => {};
    let unsubscribeReports = () => {};
    let unsubscribePrescriptions = () => {};
    let unsubscribeSymptomChecks = () => {};
    let unsubscribeVisits = () => {};

    if (doctor.role === "patient") {
      // For patient, we only need to load their own reports, prescriptions, checks
      const singlePatientQuery = query(collection(db, "patients"), where("id", "==", doctor.id));
      unsubscribePatients = onSnapshot(singlePatientQuery, (snapshot) => {
        const patientsData: Patient[] = [];
        snapshot.forEach((doc) => patientsData.push(doc.data() as Patient));
        setPatients(patientsData);
      });

      const reportsQuery = query(collection(db, "reports"), where("patientId", "==", doctor.id));
      unsubscribeReports = onSnapshot(reportsQuery, (snapshot) => {
        const reportsData: Report[] = [];
        const analyzedData: AnalyzedReport[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.diagnosis === "AI_ANALYSIS") {
            try {
              const parsed = JSON.parse(data.content);
              analyzedData.push({
                id: data.id,
                patientId: data.patientId,
                doctorId: data.doctorId,
                fileName: parsed.fileName || "Analyzed Report",
                uploadDate: data.date,
                extractedData: parsed.extractedData,
                summary: parsed.summary,
                insights: parsed.insights,
                recommendations: parsed.recommendations
              });
            } catch (e) {}
          } else {
            reportsData.push(data as Report);
          }
        });
        setReports(reportsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setAnalyzedReports(analyzedData.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()));
      });

      const prescriptionsQuery = query(collection(db, "prescriptions"), where("patientId", "==", doctor.id));
      unsubscribePrescriptions = onSnapshot(prescriptionsQuery, (snapshot) => {
        const prescriptionsData: Prescription[] = [];
        snapshot.forEach((doc) => prescriptionsData.push(doc.data() as Prescription));
        setPrescriptions(prescriptionsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      });

      const checksQuery = query(collection(db, "symptomChecks"), where("patientId", "==", doctor.id));
      unsubscribeSymptomChecks = onSnapshot(checksQuery, (snapshot) => {
        const checksData: SymptomCheck[] = [];
        snapshot.forEach((doc) => checksData.push(doc.data() as SymptomCheck));
        setSymptomHistory(checksData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      });

      const visitsQuery = query(collection(db, "visits"), where("patientId", "==", doctor.id));
      unsubscribeVisits = onSnapshot(visitsQuery, (snapshot) => {
        const visitsData: any[] = [];
        snapshot.forEach((doc) => visitsData.push(doc.data()));
        setVisits(visitsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      });
      
    } else {
      const patientsQuery = query(collection(db, "patients"), where("doctorId", "==", doctor.id));
      unsubscribePatients = onSnapshot(patientsQuery, (snapshot) => {
        const patientsData: Patient[] = [];
        snapshot.forEach((doc) => patientsData.push(doc.data() as Patient));
        setPatients(patientsData);
      }, (error) => handleFirestoreError(error, OperationType.LIST, "patients"));

      const reportsQuery = query(collection(db, "reports"), where("doctorId", "==", doctor.id));
      unsubscribeReports = onSnapshot(reportsQuery, (snapshot) => {
        const reportsData: Report[] = [];
        const analyzedData: AnalyzedReport[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.diagnosis === "AI_ANALYSIS") {
            try {
              const parsed = JSON.parse(data.content);
              analyzedData.push({
                id: data.id,
                patientId: data.patientId,
                doctorId: data.doctorId,
                fileName: parsed.fileName || "Analyzed Report",
                uploadDate: data.date,
                extractedData: parsed.extractedData,
                summary: parsed.summary,
                insights: parsed.insights,
                recommendations: parsed.recommendations
              });
            } catch (e) {
              console.error("Failed to parse AI_ANALYSIS report", e);
            }
          } else {
            reportsData.push(data as Report);
          }
        });
        
        setReports(reportsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setAnalyzedReports(analyzedData.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()));
      }, (error) => handleFirestoreError(error, OperationType.LIST, "reports"));

      const prescriptionsQuery = query(collection(db, "prescriptions"), where("doctorId", "==", doctor.id));
      unsubscribePrescriptions = onSnapshot(prescriptionsQuery, (snapshot) => {
        const prescriptionsData: Prescription[] = [];
        snapshot.forEach((doc) => prescriptionsData.push(doc.data() as Prescription));
        setPrescriptions(prescriptionsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }, (error) => handleFirestoreError(error, OperationType.LIST, "prescriptions"));

      const symptomChecksQuery = query(collection(db, "symptomChecks"), where("doctorId", "==", doctor.id));
      unsubscribeSymptomChecks = onSnapshot(symptomChecksQuery, (snapshot) => {
        const checksData: SymptomCheck[] = [];
        snapshot.forEach((doc) => checksData.push(doc.data() as SymptomCheck));
        setSymptomHistory(checksData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }, (error) => handleFirestoreError(error, OperationType.LIST, "symptomChecks"));

      const visitsQuery = query(collection(db, "visits"), where("doctorId", "==", doctor.id));
      unsubscribeVisits = onSnapshot(visitsQuery, (snapshot) => {
        const visitsData: any[] = [];
        snapshot.forEach((doc) => visitsData.push(doc.data()));
        setVisits(visitsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }, (error) => handleFirestoreError(error, OperationType.LIST, "visits"));
    }

    return () => {
      unsubscribePatients();
      unsubscribeReports();
      unsubscribePrescriptions();
      unsubscribeSymptomChecks();
      unsubscribeVisits();
    };
  }, [doctor?.id, doctor?.role, setPatients, setReports, setPrescriptions, setAnalyzedReports, setSymptomHistory, setVisits]);

  return <>{children}</>;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const doctor = useStore((state) => state.doctor);
  const isAuthReady = useStore((state) => state.isAuthReady);
  
  if (!isAuthReady) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div></div>;
  }
  
  if (!doctor) {
    return <Navigate to="/login" replace />;
  }

  // Prevent doctors from going to patient-portal, and patients from going to dashboard
  const patientAllowedRoutes = ["/patient-portal", "/profile", "/specialists", "/about", "/settings"];
  if (doctor.role === "patient" && !patientAllowedRoutes.includes(window.location.pathname)) {
    return <Navigate to="/patient-portal" replace />;
  }
  if (doctor.role !== "patient" && window.location.pathname === "/patient-portal") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <FirebaseProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/patients/:id" element={<PatientProfile />} />
            <Route path="/symptom-checker" element={<SymptomChecker />} />
            <Route path="/chatbot" element={<Chatbot />} />
            <Route path="/history" element={<History />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/patient-portal" element={<PatientPortal />} />
            <Route path="/specialists" element={<SpecialistFinder />} />
            <Route path="/about" element={<About />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </FirebaseProvider>
  );
}
