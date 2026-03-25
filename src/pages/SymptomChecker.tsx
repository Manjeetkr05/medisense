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
  Stethoscope,
  MapPin,
  FileCheck,
  AlertOctagon,
  Pill,
  ChevronDown,
  ChevronUp,
  Info
} from "lucide-react";
import { useStore } from "../store/useStore";
import { predictDiseases } from "../lib/gemini";
import { PredictionResult, Visit } from "../types";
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
  const [results, setResults] = useState<PredictionResult | null>(null);
  const [error, setError] = useState("");
  const [fallbackNotice, setFallbackNotice] = useState("");
  const [soapExpanded, setSoapExpanded] = useState(false);

  const { patients, activePatientId, setActivePatient, addSymptomCheck, addVisit, addPrescription } = useStore();
  const [selectedDiagnosis, setSelectedDiagnosis] = useState<string | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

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
    setFallbackNotice("");
    setResults(null);
    setSelectedDiagnosis(null);
    setSaveSuccess(false);

    const patient = patients.find((p) => p.id === activePatientId);
    const patientInfo = patient
      ? `${patient.age}yo ${patient.gender}, Medical History: ${patient.medicalHistory || 'None'}`
      : undefined;

    try {
      const prediction = await predictDiseases(symptoms, patientInfo);
      if (prediction?._usedFallbackModel) {
        setFallbackNotice(prediction._fallbackNotice || "Results generated using fallback model due to quota limits.");
      }
      setResults(prediction);
    } catch (err: any) {
      console.error('Symptom checking error:', err);
      setError(err.message || "Failed to analyze symptoms. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (level: string) => {
    const lower = level.toLowerCase();
    if (lower.includes("routine") || lower.includes("low")) return "bg-green-100 text-green-800 border-green-200";
    if (lower.includes("urgent") || lower.includes("moderate")) return "bg-orange-100 text-orange-800 border-orange-200";
    if (lower.includes("immediate") || lower.includes("high") || lower.includes("critical")) return "bg-red-100 text-red-800 border-red-200";
    return "bg-slate-100 text-slate-800 border-slate-200";
  };
  
  const getRiskColor = (score: number) => {
    if (score <= 30) return "text-green-600";
    if (score <= 60) return "text-yellow-600";
    return "text-red-600";
  };
  
  const getRiskBgColor = (score: number) => {
    if (score <= 30) return "bg-green-50 border-green-200";
    if (score <= 60) return "bg-yellow-50 border-yellow-200";
    return "bg-red-50 border-red-200";
  };

  const handleSaveVisit = async () => {
    if (!results || !activePatientId || !selectedDiagnosis) return;

    setSaveLoading(true);
    const visitId = `visit-${Date.now()}`;
    const timestamp = new Date().toISOString();
    const patient = patients.find(p => p.id === activePatientId);
    const severity = results.riskScore > 70 ? "High" : (results.riskScore > 30 ? "Medium" : "Low");

    try {
      // 1. Save full Visit record to top-level visits collection
      const visitData: Visit = {
        id: visitId,
        patientId: activePatientId,
        doctorId: "", // will be set by store
        patientMrn: patient?.mrn || "",
        date: timestamp,
        symptoms,
        diagnosis: selectedDiagnosis,
        severity,
        emergencyAlert: results.emergencyAlert,
        clinicalSummary: results.clinicalSummary,
        riskScore: results.riskScore,
        redFlags: results.redFlags || [],
        differentialChecklist: results.differentialChecklist || [],
        suggestedInvestigations: results.suggestedInvestigations || [],
        soapNote: results.soapNote,
        prescriptionSuggestions: results.prescriptionSuggestions || [],
        patientEducationNote: results.patientEducationNote || "",
        recommendedSpecialist: results.recommendedSpecialist || "",
        disclaimer: results.disclaimer || "",
        metadata: {
          ai_confidence: 0.85,
          risk_score: results.riskScore,
          version: "2.0"
        }
      };

      await addVisit(visitData);

      // 2. Also save legacy symptom check
      await addSymptomCheck({
        id: visitId,
        visitId: visitId,
        patientId: activePatientId,
        date: timestamp,
        symptoms,
        prediction: results,
        selectedDiagnosis,
        severity,
        confirmedAt: timestamp,
        metadata: {
          ai_confidence: 0.85,
          risk_score: results.riskScore,
          version: "2.0"
        }
      } as any);

      setSaveSuccess(true);
      
      if (severity === "High" && window.confirm("This is a HIGH SEVERITY case. Would you like to use the Specialist Finder to locate a nearby expert?")) {
        navigate("/specialist-finder", { state: { diagnosis: selectedDiagnosis } });
      } else {
        setTimeout(() => navigate(`/patient/${activePatientId}`), 1500);
      }
    } catch (err: any) {
      setError("Failed to save visit record: " + err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-teal-100 p-3 rounded-xl text-teal-800">
          <Stethoscope size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Clinical Documentation Assistant
          </h1>
          <p className="text-slate-500 mt-1">
            Generate a structured differential checklist and SOAP documentation support.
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
                  <option value="" disabled>Select a patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.mrn})
                    </option>
                  ))}
                </select>
                <Button variant="outline" size="sm" className="shrink-0" onClick={() => navigate("/patients")}>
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
                {loading ? <Loader2 className="animate-spin" size={20} /> : "Analyze"}
              </Button>
            </div>
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-sm border border-red-100">
                <AlertTriangle size={16} />
                {error}
              </div>
            )}
            {fallbackNotice && (
              <div className="flex items-center gap-2 text-amber-700 bg-amber-50 p-3 rounded-lg text-sm border border-amber-200">
                <Info size={16} />
                {fallbackNotice}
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
            <HeartPulse className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-teal-700 animate-pulse" size={24} />
          </div>
          <p className="text-slate-500 font-medium animate-pulse">
            Generating Differential Checklist...
          </p>
        </div>
      )}

      {results && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-12">
          
          {/* Emergency Banner */}
          {results.emergencyAlert && (
            <div className="bg-red-600 text-white p-4 rounded-xl shadow-lg flex items-start gap-4 animate-in slide-in-from-top-4">
              <AlertOctagon size={32} className="shrink-0 animate-pulse" />
              <div>
                <h3 className="text-xl font-bold">EMERGENCY ALERT</h3>
                <p className="mt-1 opacity-90">
                  The described presentation includes critical red flags. Immediate clinical intervention or escalation may be required.
                </p>
              </div>
            </div>
          )}

          {/* Clinical Summary & Risk Score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 shadow-sm border-slate-200/60">
              <CardHeader className="pb-3 flex flex-row items-center gap-2">
                <FileCheck className="text-teal-700" size={20} />
                <CardTitle className="text-lg">Clinical Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-700 leading-relaxed">{results.clinicalSummary}</p>
                {results.redFlags?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <h4 className="text-sm font-semibold text-red-800 flex items-center gap-1.5 mb-2">
                      <AlertTriangle size={16} /> Red Flags Identified
                    </h4>
                    <ul className="list-disc pl-5 space-y-1">
                      {results.redFlags.map((flag, idx) => (
                        <li key={idx} className="text-sm text-red-700">{flag}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className={`shadow-sm border ${getRiskBgColor(results.riskScore)}`}>
              <CardHeader className="pb-3 items-center text-center">
                <CardTitle className="text-lg text-slate-800">Risk Score</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center pt-2">
                <div className={`relative flex items-center justify-center w-32 h-32 rounded-full border-8 ${getRiskColor(results.riskScore)} border-current opacity-90`}>
                  <span className={`text-4xl font-black ${getRiskColor(results.riskScore)}`}>
                    {results.riskScore}
                  </span>
                </div>
                <p className="text-xs text-slate-500 text-center mt-4">Calculated Clinical Risk (0-100)</p>
              </CardContent>
            </Card>
          </div>

          <div className="flex items-center justify-between mt-8">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert size={28} className="text-blue-700" />
              Differential Checklist (AI-Assisted)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {results.differentialChecklist?.map((diff, index) => (
              <Card key={index} className="shadow-sm border-slate-200/60 flex flex-col h-full">
                <CardHeader className={`bg-slate-50/50 pb-3 transition-all cursor-pointer border-l-4 ${selectedDiagnosis === diff.condition ? 'border-l-teal-600 bg-teal-50/50' : 'border-l-transparent'}`} onClick={() => setSelectedDiagnosis(diff.condition)}>
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${selectedDiagnosis === diff.condition ? 'border-teal-600 bg-teal-600' : 'border-slate-300'}`}>
                        {selectedDiagnosis === diff.condition && <CheckCircle2 size={12} className="text-white" />}
                      </div>
                      <CardTitle className="text-xl text-slate-900 leading-tight">
                        <span className="text-slate-400 mr-2">#{index + 1}</span>
                        {diff.condition}
                      </CardTitle>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider shrink-0 ${getUrgencyColor(diff.urgency)}`}>
                      {diff.urgency}
                    </span>
                  </div>
                  <CardDescription className="font-medium text-slate-700 mt-1 pl-8">
                    Probability: <span className="text-slate-900 font-bold">{diff.probability}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4 flex-1 flex flex-col gap-4">
                  <div>
                    <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Supporting Symptoms</h5>
                    <div className="flex flex-wrap gap-1.5">
                      {diff.supportingSymptoms?.map((sym, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-green-50 text-green-700 border border-green-200 rounded-md">
                          + {sym}
                        </span>
                      ))}
                    </div>
                  </div>
                  {diff.arguingAgainst?.length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Arguing Against</h5>
                      <div className="flex flex-wrap gap-1.5">
                        {diff.arguingAgainst?.map((sym, i) => (
                          <span key={i} className="text-xs px-2 py-1 bg-gray-50 text-gray-600 border border-gray-200 rounded-md">
                            - {sym}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-auto pt-4 border-t border-slate-100">
                    <h5 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-2">Confirming Test</h5>
                    <div className="text-sm px-3 py-2 bg-blue-50 text-blue-900 border border-blue-100 rounded-md inline-block flex items-center justify-between">
                      {diff.confirmingTest}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <Card className="shadow-sm border-slate-200/60 h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity size={18} className="text-purple-600" />
                  Suggested Investigations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {results.suggestedInvestigations?.map((inv, idx) => (
                    <li key={idx} className="flex flex-col gap-1 p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="flex justify-between items-start">
                        <span className="font-semibold text-slate-900">{inv.test}</span>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full shrink-0 ml-2 ${inv.priority === 'High' ? 'bg-red-100 text-red-700' : inv.priority === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-200 text-slate-700'}`}>
                          {inv.priority}
                        </span>
                      </div>
                      <span className="text-xs text-slate-600 mt-1 block">{inv.reason}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <div className="space-y-6 flex flex-col h-full">
              <Card className="shadow-sm border-blue-200 bg-blue-50/30">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-blue-900">
                    <Users size={18} className="text-blue-600" />
                    Specialist Referral
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-800 font-medium mb-4">
                    Recommended: <span className="font-bold text-blue-700">{results.recommendedSpecialist || "None specified"}</span>
                  </p>
                  {results.recommendedSpecialist && (
                    <Button onClick={() => navigate("/find-specialist", { state: { specialty: results.recommendedSpecialist }})} variant="default" className="w-full bg-blue-600 hover:bg-blue-700">
                      <MapPin size={16} className="mr-2" /> Find Nearby Specialist
                    </Button>
                  )}
                </CardContent>
              </Card>

              {results.prescriptionSuggestions?.length > 0 && (
                <Card className="shadow-sm border-slate-200/60 flex-1">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Pill size={18} className="text-teal-600" />
                      Prescription Suggestions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {results.prescriptionSuggestions.map((med, idx) => (
                        <div key={idx} className="p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-semibold text-teal-900">{med.genericName}</span>
                            <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded uppercase tracking-wide">
                              {med.duration}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 font-medium">{med.dosage} - {med.frequency}</p>
                          {med.contraindications?.length > 0 && (
                            <p className="text-[10px] text-red-600 mt-2 bg-red-50 p-1.5 rounded-md flex items-start">
                              <AlertTriangle size={12} className="inline mr-1 mt-0.5 shrink-0" />
                              <span className="font-semibold">Contraindications:</span> <span className="ml-1">{med.contraindications.join(", ")}</span>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* SOAP Note Collapsible */}
          <Card className="shadow-sm border-slate-200/60 mt-6">
            <CardHeader className="pb-3 cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => setSoapExpanded(!soapExpanded)}>
              <div className="flex justify-between items-center text-slate-800">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileCheck size={18} className="text-slate-600" />
                  Generated SOAP Note
                </CardTitle>
                {soapExpanded ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </div>
            </CardHeader>
            {soapExpanded && (
              <CardContent className="pt-4 border-t border-slate-100 animate-in slide-in-from-top-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <h4 className="font-bold text-slate-800 mb-2 border-b pb-1 flex items-center gap-2">Subjective</h4>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{results.soapNote?.Subjective}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <h4 className="font-bold text-slate-800 mb-2 border-b pb-1 flex items-center gap-2">Objective</h4>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{results.soapNote?.Objective}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <h4 className="font-bold text-slate-800 mb-2 border-b pb-1 flex items-center gap-2">Assessment</h4>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{results.soapNote?.Assessment}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <h4 className="font-bold text-slate-800 mb-2 border-b pb-1 flex items-center gap-2">Plan</h4>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{results.soapNote?.Plan}</p>
                  </div>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Patient Education Note */}
          <div className="bg-teal-50 border border-teal-100 p-4 rounded-xl mt-6 shadow-sm">
            <h4 className="font-bold text-teal-800 mb-2 flex items-center gap-2">
              <Activity size={16} /> Patient Education Note
            </h4>
            <p className="text-sm text-teal-900 leading-relaxed">{results.patientEducationNote}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-start gap-3 text-sm text-slate-600 shadow-sm mt-8">
            <AlertTriangle className="shrink-0 mt-0.5 text-slate-400" size={20} />
            <p className="leading-relaxed text-slate-500">
              <strong className="text-slate-700">Clinical Disclaimer:</strong> {results.disclaimer || "This is a documentation aid. Final clinical decision belongs to the treating physician."}
            </p>
          </div>
          <div className="sticky bottom-6 flex justify-center py-4 bg-white/80 backdrop-blur-md border border-slate-200 rounded-2xl shadow-2xl z-50">
            <div className="flex flex-col items-center gap-3 px-6">
              {!selectedDiagnosis && (
                <p className="text-sm font-medium text-slate-500 animate-pulse">
                  Select a diagnosis from the checklist above to confirm visit
                </p>
              )}
              <Button 
                onClick={handleSaveVisit}
                disabled={!selectedDiagnosis || saveLoading || saveSuccess}
                className={`h-14 px-12 rounded-xl text-lg font-bold shadow-lg transition-all ${saveSuccess ? 'bg-green-600' : 'bg-teal-700 hover:bg-teal-800'}`}
              >
                {saveLoading ? <Loader2 className="animate-spin mr-2" /> : saveSuccess ? <CheckCircle2 className="mr-2" /> : <FileCheck className="mr-2" />}
                {saveLoading ? "Saving Visit..." : saveSuccess ? "Visit Saved Successfully!" : "Confirm & Save Clinical Visit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
