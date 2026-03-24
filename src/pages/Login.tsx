import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stethoscope, ArrowRight, Loader2 } from "lucide-react";
import { useStore } from "../store/useStore";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { signInWithGoogle, registerWithEmail, loginWithEmail, db } from "../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Patient } from "../types";

export default function Login() {
  const login = useStore((state) => state.login);
  const logout = useStore((state) => state.logout);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isPatientLogin, setIsPatientLogin] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [mrn, setMrn] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");
      const user = await signInWithGoogle();
      // The actual doctor document creation and login state update 
      // will be handled by the onAuthStateChanged listener in App.tsx
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Login failed", error);
      setError(error.message || "Failed to sign in with Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || (isSignUp && !name)) {
      setError("Please fill in all required fields.");
      return;
    }
    
    try {
      setLoading(true);
      setError("");
      if (isSignUp) {
        await registerWithEmail(email, password);
        // We might want to update the user's profile with their name here
        // But for now, App.tsx will create the doctor document
      } else {
        await loginWithEmail(email, password);
      }
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Auth failed", error);
      setError(error.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handlePatientAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mrn || !contact) {
      setError("Please fill in both MRN and Contact Number.");
      return;
    }
    
    try {
      setLoading(true);
      setError("");
      
      const q = query(collection(db, "patients"), where("mrn", "==", mrn.trim()), where("contact", "==", contact.trim()));
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const patientData = snap.docs[0].data() as Patient;
        // Clear any stale data from previous doctor session
        logout();
        // Then login as patient
        login({
          id: patientData.id,
          name: patientData.name,
          email: patientData.contact || "",
          specialty: "Patient",
          role: "patient",
        });
        navigate("/patient-portal");
      } else {
        setError("Invalid MRN or Contact Number.");
      }
    } catch (error: any) {
      console.error("Patient login failed", error);
      setError("Login failed. Check connection or credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans p-4">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
      </div>

      <div className="z-10 w-full max-w-md">
        <div className="flex justify-center mb-8 text-teal-800">
          <Stethoscope size={48} strokeWidth={2.5} />
        </div>

        <Card className="shadow-xl border-slate-200/60 bg-white/90 backdrop-blur-sm">
          <CardHeader className="space-y-2 text-center pb-6">
            <div className="flex justify-center mb-4 space-x-2">
              <Button 
                variant={isPatientLogin ? "outline" : "default"} 
                className={!isPatientLogin ? "bg-teal-700 hover:bg-teal-800 text-white" : "text-teal-700 border-teal-200"}
                onClick={() => { setIsPatientLogin(false); setError(""); }}
              >
                Doctor Login
              </Button>
              <Button 
                variant={!isPatientLogin ? "outline" : "default"} 
                className={isPatientLogin ? "bg-teal-700 hover:bg-teal-800 text-white" : "text-teal-700 border-teal-200"}
                onClick={() => { setIsPatientLogin(true); setError(""); }}
              >
                Patient Login
              </Button>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
              {isPatientLogin ? "Patient Portal" : "Doctor Portal"}
            </CardTitle>
            <CardDescription className="text-slate-500">
              {isPatientLogin ? "Access your clinical records and prescriptions" : "Secure access for healthcare professionals"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 flex flex-col items-center">
            {error && (
              <div className="w-full p-3 bg-red-50 text-red-600 border border-red-200 rounded-md text-sm text-center">
                {error}
              </div>
            )}
            
            {isPatientLogin ? (
              <form onSubmit={handlePatientAuth} className="w-full space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Medical Record Number (MRN)</label>
                  <Input
                    type="text"
                    placeholder="e.g. MRN-12345"
                    value={mrn}
                    onChange={(e) => setMrn(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Contact Number</label>
                  <Input
                    type="text"
                    placeholder="e.g. +91 9876543210"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 text-base shadow-md hover:shadow-lg transition-all bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center gap-2 mt-4"
                >
                  {loading && <Loader2 className="animate-spin h-4 w-4" />}
                  Access Patient Portal
                </Button>
              </form>
            ) : (
              <>
                <form onSubmit={handleEmailAuth} className="w-full space-y-4">
                  {isSignUp && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Full Name</label>
                      <Input
                        type="text"
                        placeholder="Dr. John Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required={isSignUp}
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Email</label>
                    <Input
                      type="email"
                      placeholder="doctor@hospital.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Password</label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 text-base shadow-md hover:shadow-lg transition-all bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center gap-2"
                  >
                    {loading && <Loader2 className="animate-spin h-4 w-4" />}
                    {isSignUp ? "Create Account" : "Sign In"}
                  </Button>
                </form>

                <div className="w-full flex items-center gap-4 my-2">
                  <div className="h-px bg-slate-200 flex-1"></div>
                  <span className="text-sm text-slate-400">OR</span>
                  <div className="h-px bg-slate-200 flex-1"></div>
                </div>

                <Button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  type="button"
                  className="w-full h-12 text-base shadow-sm hover:shadow-md transition-all bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center gap-3"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
                  Continue with Google
                </Button>
                
                <div className="mt-4 text-center text-sm text-slate-600">
                  {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-teal-700 font-semibold hover:underline"
                  >
                    {isSignUp ? "Sign In" : "Sign Up"}
                  </button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-sm text-slate-500 mt-8">
          Authorized personnel only. All access is logged and monitored.
        </p>
      </div>
    </div>
  );
}
