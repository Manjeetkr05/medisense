import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  HeartPulse,
  AlertTriangle,
  ShieldAlert,
  Activity,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Users,
} from "lucide-react";
import { useStore } from "../store/useStore";
import { predictDiseases } from "../lib/gemini";
import { PredictionResult } from "../types";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

export default function SymptomChecker() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialSymptoms = location.state?.initialSymptoms || "";
  const [symptoms, setSymptoms] = useState(initialSymptoms);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<PredictionResult[] | null>(null);
  const [error, setError] = useState("");

  const { patients, activePatientId, setActivePatient, addSymptomCheck } =
    useStore();

  useEffect(() => {
    if (initialSymptoms && activePatientId && !results && !loading) {
      handleAnalyze(new Event("submit") as any);
    }
  }, [initialSymptoms, activePatientId]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.trim()) return;
    if (!activePatientId) {
      setError("Please select a patient first.");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    const patient = patients.find((p) => p.id === activePatientId);
    const patientInfo = patient
      ? `${patient.age}yo ${patient.gender}`
      : undefined;

    try {
      const predictions = await predictDiseases(symptoms, patientInfo);
      setResults(predictions);
      addSymptomCheck({
        id: Date.now().toString(),
        patientId: activePatientId,
        date: new Date().toISOString(),
        symptoms,
        predictions,
      });
    } catch (err) {
      console.error(err);
      setError("Failed to analyze symptoms. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (level: string) => {
    switch (level) {
      case "Low":
        return "bg-green-100 text-green-800 border-green-200";
      case "Moderate":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "High":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "Critical":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-teal-100 p-3 rounded-xl text-teal-800">
          <HeartPulse size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Clinical Analysis
          </h1>
          <p className="text-slate-500 mt-1">
            AI-assisted differential diagnosis and clinical recommendations.
          </p>
        </div>
      </div>

      <Card className="shadow-md border-slate-200/60 overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-teal-500 to-blue-600"></div>
        <CardHeader className="bg-slate-50/50 pb-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity size={20} className="text-teal-700" />
                Patient Assessment
              </CardTitle>
              <CardDescription>
                Select a patient and describe clinical presentation.
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full md:w-auto">
              <div className="flex items-center gap-2 w-full">
                <Users size={16} className="text-slate-400 shrink-0" />
                <select
                  className="flex-1 sm:w-auto h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 min-w-[200px]"
                  value={activePatientId || ""}
                  onChange={(e) => {
                    setActivePatient(e.target.value);
                    setError("");
                  }}
                >
                  <option value="" disabled>
                    Select a patient...
                  </option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.mrn})
                    </option>
                  ))}
                </select>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => navigate("/patients")}
                >
                  Add
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="e.g., Patient presents with acute LUQ pain, radiating to back..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="flex-1 h-14 px-4 text-base shadow-sm rounded-xl border-slate-300 focus:border-teal-500 focus:ring-teal-500"
              />
              <Button
                type="submit"
                disabled={loading || !symptoms.trim() || !activePatientId}
                className="h-14 rounded-xl px-8 shadow-sm bg-teal-700 hover:bg-teal-800 w-full sm:w-auto shrink-0"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  "Analyze"
                )}
              </Button>
            </div>
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-sm border border-red-100">
                <AlertTriangle size={16} />
                {error}
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {loading && (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-teal-100 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-teal-700 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
            <HeartPulse
              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-teal-700 animate-pulse"
              size={24}
            />
          </div>
          <p className="text-slate-500 font-medium animate-pulse">
            Generating differential diagnosis...
          </p>
        </div>
      )}

      {results && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
              <ShieldAlert size={24} className="text-blue-700" />
              Differential Diagnosis
            </h2>
            <span className="text-sm text-slate-500">
              AI-Generated Insights
            </span>
          </div>

          <div className="grid gap-6">
            {results.map((result, index) => (
              <Card
                key={index}
                className={`overflow-hidden border-l-4 shadow-sm ${
                  result.urgencyLevel === "Critical"
                    ? "border-l-red-500"
                    : result.urgencyLevel === "High"
                      ? "border-l-orange-500"
                      : result.urgencyLevel === "Moderate"
                        ? "border-l-yellow-500"
                        : "border-l-green-500"
                }`}
              >
                <CardHeader className="pb-3 flex flex-row items-start justify-between bg-slate-50/30">
                  <div>
                    <CardTitle className="text-xl text-slate-900">
                      {result.disease}
                    </CardTitle>
                    <CardDescription className="mt-1 text-slate-700">
                      {result.explanation}
                    </CardDescription>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${getUrgencyColor(result.urgencyLevel)}`}
                  >
                    {result.urgencyLevel} Risk
                  </span>
                </CardHeader>
                <CardContent className="pt-4 space-y-6">
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                      <CheckCircle2 size={18} className="text-teal-700" />
                      Clinical Next Steps & Precautions
                    </h4>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {result.precautions.map((precaution, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100"
                        >
                          <ChevronRight
                            size={16}
                            className="text-teal-600 shrink-0 mt-0.5"
                          />
                          <span>{precaution}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
                    <AlertTriangle
                      className="text-blue-700 shrink-0 mt-0.5"
                      size={20}
                    />
                    <div>
                      <h4 className="font-semibold text-blue-900 text-sm mb-1">
                        Specialist / Follow-up Recommendation
                      </h4>
                      <p className="text-sm text-blue-800 leading-relaxed">
                        {result.doctorRecommendation}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl flex items-start gap-3 text-sm text-yellow-800 shadow-sm">
            <AlertTriangle className="shrink-0 mt-0.5" size={20} />
            <p>
              <strong>Clinical Disclaimer:</strong> MediSense Pro is a clinical
              decision support tool powered by AI. It is not a substitute for
              professional medical judgment. Always verify findings and follow
              institutional protocols.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
