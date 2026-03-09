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
import { useStore } from "./store/useStore";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, onSnapshot, doc, getDoc, setDoc } from "firebase/firestore";
import { Patient, Report, Prescription, SymptomCheck, Doctor } from "./types";

function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const { 
    setAuthReady, 
    login, 
    logout, 
    setPatients, 
    setReports, 
    setPrescriptions, 
    setSymptomHistory,
    doctor
  } = useStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const doctorRef = doc(db, "doctors", user.uid);
          const doctorSnap = await getDoc(doctorRef);

          if (doctorSnap.exists()) {
            const docData = doctorSnap.data() as Doctor;
            const isAdmin = user.email === "gurjotgagan@gmail.com";
            const needsUpdate =
              (isAdmin && (docData.role !== "admin" || docData.status !== "approved")) ||
              (!isAdmin && docData.status === "pending");

            if (needsUpdate) {
              const updatedDoctor = {
                ...docData,
                role: isAdmin ? ("admin" as const) : docData.role,
                status: "approved" as const,
                uid: user.uid,
                id: user.uid,
              };
              await setDoc(doctorRef, updatedDoctor, { merge: true });
              login(updatedDoctor);
            } else {
              login(docData);
            }
          } else {
            const isDefaultAdmin = user.email === "gurjotgagan@gmail.com";
            // Create new doctor document
            const newDoctor: Doctor = {
              id: user.uid,
              name: user.displayName || "Doctor",
              email: user.email || "",
              specialty: "General Practice",
              role: isDefaultAdmin ? "admin" : "doctor",
              status: "approved", // Auto-approve all new accounts
            };
            
            // We need to use the uid field for the rules
            await setDoc(doctorRef, { ...newDoctor, uid: user.uid });
            login(newDoctor);
          }
        } catch (error) {
          console.error("Error fetching/creating doctor profile:", error);
          // Fallback login if firestore fails
          login({
            id: user.uid,
            name: user.displayName || "Doctor",
            email: user.email || "",
            specialty: "General Practice",
            role: "doctor",
            status: "pending",
          });
        }
      } else {
        logout();
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [login, logout, setAuthReady]);

  useEffect(() => {
    if (!doctor?.id) return;

    const patientsQuery = query(collection(db, "patients"), where("doctorId", "==", doctor.id));
    const unsubscribePatients = onSnapshot(patientsQuery, (snapshot) => {
      const patientsData: Patient[] = [];
      snapshot.forEach((doc) => patientsData.push(doc.data() as Patient));
      setPatients(patientsData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, "patients"));

    const reportsQuery = query(collection(db, "reports"), where("doctorId", "==", doctor.id));
    const unsubscribeReports = onSnapshot(reportsQuery, (snapshot) => {
      const reportsData: Report[] = [];
      snapshot.forEach((doc) => reportsData.push(doc.data() as Report));
      setReports(reportsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    }, (error) => handleFirestoreError(error, OperationType.LIST, "reports"));

    const prescriptionsQuery = query(collection(db, "prescriptions"), where("doctorId", "==", doctor.id));
    const unsubscribePrescriptions = onSnapshot(prescriptionsQuery, (snapshot) => {
      const prescriptionsData: Prescription[] = [];
      snapshot.forEach((doc) => prescriptionsData.push(doc.data() as Prescription));
      setPrescriptions(prescriptionsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    }, (error) => handleFirestoreError(error, OperationType.LIST, "prescriptions"));

    const symptomChecksQuery = query(collection(db, "symptomChecks"), where("doctorId", "==", doctor.id));
    const unsubscribeSymptomChecks = onSnapshot(symptomChecksQuery, (snapshot) => {
      const checksData: SymptomCheck[] = [];
      snapshot.forEach((doc) => checksData.push(doc.data() as SymptomCheck));
      setSymptomHistory(checksData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    }, (error) => handleFirestoreError(error, OperationType.LIST, "symptomChecks"));

    return () => {
      unsubscribePatients();
      unsubscribeReports();
      unsubscribePrescriptions();
      unsubscribeSymptomChecks();
    };
  }, [doctor?.id, setPatients, setReports, setPrescriptions, setSymptomHistory]);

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

  if (doctor.status === 'pending') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full space-y-6">
          <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Account Pending Approval</h2>
          <p className="text-slate-600">
            Your account has been created and is currently pending administrator approval. 
            You will be able to access the platform once your credentials have been verified.
          </p>
          <button 
            onClick={() => {
              useStore.getState().logout();
              auth.signOut();
            }}
            className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors font-medium"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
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
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </FirebaseProvider>
  );
}
