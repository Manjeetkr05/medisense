import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../store/useStore";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../components/ui/card";
import {
  User,
  FileText,
  Printer,
  Activity,
  Save,
  ArrowLeft,
  Loader2,
  Stethoscope,
  Pill,
  UploadCloud,
  AlertTriangle,
  CheckCircle2
} from "lucide-react";
import { generateReport, generatePrescription, analyzeMedicalReport } from "../lib/gemini";

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { doctor, patients, updatePatient, addReport, reports, symptomHistory, prescriptions, addPrescription, analyzedReports, addAnalyzedReport } = useStore();
  
  const patient = patients.find((p) => p.id === id);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    chiefComplaints: patient?.chiefComplaints || "",
    medicalHistory: patient?.medicalHistory || "",
    allergies: patient?.allergies || "",
  });
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingPrescription, setIsGeneratingPrescription] = useState(false);
  const [printingPrescriptionId, setPrintingPrescriptionId] = useState<string | null>(null);
  const [pendingReport, setPendingReport] = useState<{ content: string, diagnosis: string } | null>(null);
  const [pendingPrescription, setPendingPrescription] = useState<{ medications: string[], instructions: string, diagnosis: string } | null>(null);
  
  const [isAnalyzingFile, setIsAnalyzingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"history" | "prescriptions" | "lab_reports">("history");
  
  if (!patient) {
    return <div className="p-8 text-center text-slate-500">Patient not found</div>;
  }

  const patientReports = reports.filter(r => r.patientId === patient.id);
  const patientChecks = symptomHistory.filter(s => s.patientId === patient.id);
  const patientPrescriptions = prescriptions.filter(p => p.patientId === patient.id);
  const patientAnalyzedReports = analyzedReports?.filter(r => r.patientId === patient.id) || [];

  const handleSave = () => {
    updatePatient(patient.id, formData);
    setIsEditing(false);
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      const recentCheck = patientChecks[0];
      const diagnosis = recentCheck ? recentCheck.predictions[0]?.disease : "Pending Evaluation";
      
      const reportContent = await generateReport({
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        chiefComplaints: formData.chiefComplaints,
        medicalHistory: formData.medicalHistory,
        allergies: formData.allergies,
        recentSymptoms: recentCheck?.symptoms || "None recorded",
        diagnosis: diagnosis
      });

      setPendingReport({ content: reportContent, diagnosis });
    } catch (error) {
      console.error("Failed to generate report", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveReport = () => {
    if (!pendingReport) return;
    addReport({
      id: Date.now().toString(),
      patientId: patient.id,
      date: new Date().toISOString(),
      content: pendingReport.content,
      diagnosis: pendingReport.diagnosis
    });
    setPendingReport(null);
  };

  const handleGeneratePrescription = async () => {
    setIsGeneratingPrescription(true);
    try {
      const recentCheck = patientChecks[0];
      const diagnosis = recentCheck ? recentCheck.predictions[0]?.disease : "Pending Evaluation";
      
      const prescriptionData = await generatePrescription({
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        allergies: formData.allergies,
        diagnosis: diagnosis
      });

      setPendingPrescription({
        medications: prescriptionData.medications,
        instructions: prescriptionData.instructions,
        diagnosis: diagnosis
      });
    } catch (error) {
      console.error("Failed to generate prescription", error);
    } finally {
      setIsGeneratingPrescription(false);
    }
  };

  const handleSavePrescription = () => {
    if (!pendingPrescription) return;
    addPrescription({
      id: Date.now().toString(),
      patientId: patient.id,
      date: new Date().toISOString(),
      medications: pendingPrescription.medications,
      instructions: pendingPrescription.instructions,
      diagnosis: pendingPrescription.diagnosis
    });
    setPendingPrescription(null);
  };

  const handlePrintPrescription = (prescriptionId: string) => {
    setPrintingPrescriptionId(prescriptionId);
    setTimeout(() => {
      window.print();
      setPrintingPrescriptionId(null);
    }, 100);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Size check (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File size exceeds 5MB limit.");
      return;
    }

    const allowedTypes = [
      "application/pdf", 
      "text/plain", 
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword"
    ];

    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|txt|docx|doc)$/i)) {
       setUploadError("Unsupported file type. Please upload PDF, TXT, or DOCX.");
       return;
    }

    setUploadError(null);
    setIsAnalyzingFile(true);

    try {
      const analyzedData = await analyzeMedicalReport(file);
      
      const newAnalyzedReport = {
        id: Date.now().toString(),
        patientId: patient.id,
        fileName: file.name,
        uploadDate: new Date().toISOString(),
        extractedData: analyzedData.extractedData,
        summary: analyzedData.summary,
        insights: analyzedData.insights,
        recommendations: analyzedData.recommendations
      };

      await addAnalyzedReport(newAnalyzedReport);
      // Switch to the lab reports tab to see the new upload
      setActiveTab("lab_reports");
      
    } catch (error: any) {
      console.error("Report Analysis Error:", error);
      setUploadError(error.message || "Failed to analyze report.");
    } finally {
      setIsAnalyzingFile(false);
      // Reset file input so same file can be uploaded again if needed
      e.target.value = '';
    }
  };

  const prescriptionToPrint = prescriptions.find(p => p.id === printingPrescriptionId);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="sm" onClick={() => navigate("/patients")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Roster
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Patient Details Sidebar */}
        <div className="w-full md:w-1/3 space-y-6">
          <Card className="shadow-sm border-slate-200/60">
            <CardHeader className="bg-slate-50/50 pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <User size={20} className="text-teal-700" />
                  Patient Details
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                  className="h-8 px-2 text-teal-700 hover:text-teal-800 hover:bg-teal-50"
                >
                  {isEditing ? <><Save size={16} className="mr-1"/> Save</> : "Edit"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div className="text-slate-500">Name:</div>
                <div className="font-medium">{patient.name}</div>
                <div className="text-slate-500">MRN:</div>
                <div className="font-mono">{patient.mrn}</div>
                <div className="text-slate-500">Age/Gender:</div>
                <div>{patient.age} • {patient.gender}</div>
              </div>
              
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Chief Complaints</label>
                  {isEditing ? (
                    <textarea 
                      className="w-full mt-1 p-2 text-sm border rounded-md focus:ring-teal-500 focus:border-teal-500"
                      rows={3}
                      value={formData.chiefComplaints}
                      onChange={e => setFormData({...formData, chiefComplaints: e.target.value})}
                    />
                  ) : (
                    <p className="mt-1 text-slate-700">{patient.chiefComplaints || "None recorded"}</p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Medical History</label>
                  {isEditing ? (
                    <textarea 
                      className="w-full mt-1 p-2 text-sm border rounded-md focus:ring-teal-500 focus:border-teal-500"
                      rows={3}
                      value={formData.medicalHistory}
                      onChange={e => setFormData({...formData, medicalHistory: e.target.value})}
                    />
                  ) : (
                    <p className="mt-1 text-slate-700">{patient.medicalHistory || "None recorded"}</p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Allergies</label>
                  {isEditing ? (
                    <Input 
                      className="mt-1 h-8 text-sm"
                      value={formData.allergies}
                      onChange={e => setFormData({...formData, allergies: e.target.value})}
                    />
                  ) : (
                    <p className="mt-1 text-slate-700">{patient.allergies || "None recorded"}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200/60">
            <CardHeader className="bg-slate-50/50 pb-4 border-b border-slate-100">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity size={20} className="text-blue-700" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              <Button 
                onClick={handleGenerateReport} 
                disabled={isGenerating}
                className="w-full justify-start bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
              >
                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                {isGenerating ? "Generating..." : "Generate Clinical Report"}
              </Button>
              <Button 
                onClick={handleGeneratePrescription}
                disabled={isGeneratingPrescription}
                className="w-full justify-start bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
              >
                {isGeneratingPrescription ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Pill className="mr-2 h-4 w-4" />}
                {isGeneratingPrescription ? "Generating..." : "Generate Prescription"}
              </Button>
              <Button 
                onClick={() => navigate("/symptom-checker")}
                className="w-full justify-start bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200"
              >
                <Stethoscope className="mr-2 h-4 w-4" />
                New Clinical Analysis
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="w-full md:w-2/3 space-y-6">
          {/* Custom Tabs Navigation */}
          <div className="flex space-x-2 border-b border-slate-200">
            <button
              onClick={() => setActiveTab("history")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === "history"
                  ? "text-teal-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Clinical History
              {activeTab === "history" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-t-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("prescriptions")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === "prescriptions"
                  ? "text-emerald-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Prescriptions
              {activeTab === "prescriptions" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-t-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("lab_reports")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === "lab_reports"
                  ? "text-indigo-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Lab Reports
              {activeTab === "lab_reports" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-t-full" />
              )}
            </button>
          </div>

          {pendingReport && (
            <Card className="shadow-sm border-blue-200/60 bg-blue-50/30">
              <CardHeader className="pb-4 border-b border-blue-100">
                <CardTitle className="text-lg text-blue-800">Review Generated Report</CardTitle>
                <CardDescription>Edit the report before saving to the patient's record.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <textarea
                  className="w-full p-3 text-sm border border-blue-200 rounded-md focus:ring-blue-500 focus:border-blue-500 min-h-[200px]"
                  value={pendingReport.content}
                  onChange={e => setPendingReport({ ...pendingReport, content: e.target.value })}
                />
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setPendingReport(null)}>Cancel</Button>
                  <Button onClick={handleSaveReport}>Save Report</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {pendingPrescription && (
            <Card className="shadow-sm border-emerald-200/60 bg-emerald-50/30">
              <CardHeader className="pb-4 border-b border-emerald-100">
                <CardTitle className="text-lg text-emerald-800">Review Generated Prescription</CardTitle>
                <CardDescription>Edit the prescription details before saving.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div>
                  <label className="text-sm font-semibold text-emerald-800">Medications (one per line)</label>
                  <textarea
                    className="w-full mt-1 p-3 text-sm border border-emerald-200 rounded-md focus:ring-emerald-500 focus:border-emerald-500 min-h-[100px]"
                    value={pendingPrescription.medications.join('\n')}
                    onChange={e => setPendingPrescription({ ...pendingPrescription, medications: e.target.value.split('\n').filter(m => m.trim()) })}
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-emerald-800">Instructions</label>
                  <textarea
                    className="w-full mt-1 p-3 text-sm border border-emerald-200 rounded-md focus:ring-emerald-500 focus:border-emerald-500 min-h-[100px]"
                    value={pendingPrescription.instructions}
                    onChange={e => setPendingPrescription({ ...pendingPrescription, instructions: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setPendingPrescription(null)}>Cancel</Button>
                  <Button onClick={handleSavePrescription} className="bg-emerald-600 hover:bg-emerald-700">Save Prescription</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* HISTORY TAB */}
          {activeTab === "history" && (
          <Card className="shadow-sm border-slate-200/60 animate-in slide-in-from-right-4 duration-300">
            <CardHeader className="pb-4 border-b border-slate-100">
              <CardTitle className="text-lg">Generated Reports</CardTitle>
              <CardDescription>Automatically generated clinical summaries.</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {patientReports.length === 0 ? (
                <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <FileText className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                  <p>No reports generated yet.</p>
                  <p className="text-xs mt-1">Use the Quick Actions menu to generate one.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {patientReports.map(report => (
                    <div key={report.id} className="p-4 border border-slate-200 rounded-xl bg-white shadow-sm">
                      <div className="flex justify-between items-start mb-3 pb-3 border-b border-slate-100">
                        <div>
                          <h4 className="font-semibold text-slate-900">Clinical Summary</h4>
                          <p className="text-xs text-slate-500">{new Date(report.date).toLocaleString()}</p>
                        </div>
                        <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-md border border-blue-100">
                          {report.diagnosis}
                        </span>
                      </div>
                      <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap">
                        {report.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* PRESCRIPTIONS TAB */}
          {activeTab === "prescriptions" && (
          <Card className="shadow-sm border-slate-200/60 animate-in slide-in-from-right-4 duration-300">
            <CardHeader className="pb-4 border-b border-slate-100">
              <CardTitle className="text-lg">Prescriptions</CardTitle>
              <CardDescription>Generated prescriptions for the patient.</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {patientPrescriptions.length === 0 ? (
                <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <Pill className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                  <p>No prescriptions generated yet.</p>
                  <p className="text-xs mt-1">Use the Quick Actions menu to generate one.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {patientPrescriptions.map(prescription => (
                    <div key={prescription.id} className="p-4 border border-slate-200 rounded-xl bg-white shadow-sm">
                      <div className="flex justify-between items-start mb-3 pb-3 border-b border-slate-100">
                        <div>
                          <h4 className="font-semibold text-slate-900">Prescription</h4>
                          <p className="text-xs text-slate-500">{new Date(prescription.date).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-md border border-emerald-100">
                            {prescription.diagnosis}
                          </span>
                          <Button variant="outline" size="sm" onClick={() => handlePrintPrescription(prescription.id)}>
                            <Printer className="h-4 w-4 mr-1" /> Print
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-slate-800">Medications:</h5>
                        <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                          {prescription.medications.map((med, idx) => (
                            <li key={idx}>{med}</li>
                          ))}
                        </ul>
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <h5 className="text-sm font-semibold text-slate-800">Instructions:</h5>
                          <p className="text-sm text-slate-700 mt-1">{prescription.instructions}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* LAB REPORTS TAB */}
          {activeTab === "lab_reports" && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              {/* Upload Section */}
              <Card className="shadow-sm border-indigo-200/60 bg-indigo-50/20">
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 rounded-xl p-8 bg-white transition-colors hover:bg-slate-50 relative">
                    <input 
                      type="file" 
                      accept=".pdf,.txt,.doc,.docx"
                      onChange={handleFileUpload}
                      disabled={isAnalyzingFile}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                    
                    {isAnalyzingFile ? (
                      <div className="flex flex-col items-center py-4">
                        <Loader2 className="h-10 w-10 text-indigo-500 animate-spin mb-4" />
                        <p className="text-sm font-medium text-slate-700">Analyzing medical report...</p>
                        <p className="text-xs text-slate-500 mt-1 text-center max-w-[250px]">
                          Gemini AI is extracting test results and generating clinical insights.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                         <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center mb-4">
                           <UploadCloud className="h-6 w-6 text-indigo-600" />
                         </div>
                         <h3 className="text-base font-semibold text-slate-900 mb-1">Upload Medical Report</h3>
                         <p className="text-sm text-slate-500 mb-4 text-center">
                           Click or drag and drop to extract insights.<br/>
                           Supports PDF, TXT, DOCX files.
                         </p>
                         <Button variant="outline" className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 pointer-events-none">
                            Select File
                         </Button>
                      </div>
                    )}
                  </div>
                  {uploadError && (
                    <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-md flex items-start gap-2 border border-red-100">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p>{uploadError}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

               {/* Render Analyzed Reports */}
               {patientAnalyzedReports.length === 0 ? (
                <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <Activity className="mx-auto h-8 w-8 text-slate-300 mb-3" />
                  <p className="font-medium text-slate-700">No analyzed reports yet</p>
                  <p className="text-sm mt-1 max-w-sm mx-auto">Upload a patient's lab report above to automatically extract data and generate AI clinical insights.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {patientAnalyzedReports.map((report) => (
                     <Card key={report.id} className="shadow-sm border-slate-200 overflow-hidden">
                        <CardHeader className="bg-slate-50 pb-4 border-b border-slate-100">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-lg text-indigo-900 flex items-center gap-2">
                                <FileText className="h-5 w-5 text-indigo-500"/> 
                                {report.fileName}
                              </CardTitle>
                              <CardDescription className="mt-1">
                                Uploaded {new Date(report.uploadDate).toLocaleString()}
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-5 space-y-6">
                           {/* Summary */}
                           <div>
                             <h4 className="text-sm font-semibold text-slate-900 mb-2 uppercase tracking-wide">AI Summary</h4>
                             <p className="text-slate-700 bg-indigo-50/50 p-4 border border-indigo-100 rounded-lg text-sm leading-relaxed">
                               {report.summary}
                             </p>
                           </div>

                           {/* Key Findings (Abnormal Values) */}
                           {report.extractedData.abnormalValues && report.extractedData.abnormalValues.length > 0 && (
                             <div>
                               <h4 className="text-sm font-semibold text-red-800 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                                 <AlertTriangle className="h-4 w-4" />
                                 Abnormal Findings
                               </h4>
                               <ul className="space-y-2">
                                 {report.extractedData.abnormalValues.map((val, idx) => (
                                   <li key={idx} className="bg-red-50 text-red-800 text-sm p-2.5 rounded-md border border-red-100 flex items-start gap-2">
                                      <div className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                                      <span>{val}</span>
                                   </li>
                                 ))}
                               </ul>
                             </div>
                           )}

                           {/* Insights & Recommendations Grid */}
                           <div className="grid md:grid-cols-2 gap-4">
                              <div className="bg-amber-50/50 p-4 border border-amber-100 rounded-lg">
                                <h4 className="text-sm font-semibold text-amber-900 mb-2 uppercase tracking-wide">Clinical Insights</h4>
                                <p className="text-sm text-amber-900/80 leading-relaxed">
                                  {report.insights}
                                </p>
                              </div>
                              <div className="bg-emerald-50/50 p-4 border border-emerald-100 rounded-lg">
                                <h4 className="text-sm font-semibold text-emerald-900 mb-2 uppercase tracking-wide">Recommendations</h4>
                                <p className="text-sm text-emerald-900/80 leading-relaxed">
                                  {report.recommendations}
                                </p>
                              </div>
                           </div>

                           {/* Detailed Test Results Table */}
                           <div>
                             <h4 className="text-sm font-semibold text-slate-900 mb-3 uppercase tracking-wide">Extracted Value Data</h4>
                             <div className="border border-slate-200 rounded-lg overflow-hidden">
                                <table className="w-full text-sm text-left">
                                  <thead className="bg-slate-50 text-slate-600">
                                    <tr>
                                      <th className="px-4 py-3 font-medium">Test Name</th>
                                      <th className="px-4 py-3 font-medium">Result</th>
                                      <th className="px-4 py-3 font-medium">Reference Range</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 bg-white">
                                    {report.extractedData.testNames.map((testName, idx) => {
                                      const result = report.extractedData.results[testName] || "-";
                                      const range = report.extractedData.referenceRanges[testName] || "-";
                                      // Simple rudimentary check to see if it was flagged as abnormal in the array
                                      // A more sophisticated check would parse numbers, but this focuses on UX
                                      const isOftenAbnormal = report.extractedData.abnormalValues.some(abn => abn.toLowerCase().includes(testName.toLowerCase()));
                                      
                                      return (
                                      <tr key={idx} className={isOftenAbnormal ? "bg-red-50/30" : ""}>
                                        <td className="px-4 py-3 font-medium text-slate-900">
                                          <div className="flex items-center gap-2">
                                            {isOftenAbnormal && <AlertTriangle className="h-3 w-3 text-red-500" />}
                                            {testName}
                                          </div>
                                        </td>
                                        <td className={`px-4 py-3 ${isOftenAbnormal ? "text-red-700 font-medium" : "text-slate-700"}`}>{result}</td>
                                        <td className="px-4 py-3 text-slate-500">{range}</td>
                                      </tr>
                                    )})}
                                  </tbody>
                                </table>
                             </div>
                           </div>
                        </CardContent>
                     </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Printable Prescription (Hidden normally, visible during print) */}
      {prescriptionToPrint && (
        <div id="print-prescription" className="hidden bg-white text-black p-8 max-w-3xl mx-auto">
          <div className="border-b-2 border-slate-800 pb-6 mb-6 flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">MediSense Pro</h1>
              <p className="text-slate-600 mt-1">Clinical Decision Support System</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-semibold text-slate-800">Dr. {doctor?.name}</h2>
              <p className="text-slate-600">{doctor?.specialty || "General Practice"}</p>
              <p className="text-slate-600 text-sm mt-1">{doctor?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div>
              <p className="text-sm text-slate-500 uppercase tracking-wider font-semibold mb-1">Patient Name</p>
              <p className="text-lg font-medium text-slate-900">{patient.name}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 uppercase tracking-wider font-semibold mb-1">Date</p>
              <p className="text-lg font-medium text-slate-900">{new Date(prescriptionToPrint.date).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 uppercase tracking-wider font-semibold mb-1">Age / Gender</p>
              <p className="text-lg font-medium text-slate-900">{patient.age} / {patient.gender}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 uppercase tracking-wider font-semibold mb-1">MRN</p>
              <p className="text-lg font-medium text-slate-900 font-mono">{patient.mrn}</p>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-xl font-bold text-slate-900 mb-2 border-b border-slate-200 pb-2">Diagnosis</h3>
            <p className="text-lg text-slate-800">{prescriptionToPrint.diagnosis}</p>
          </div>

          <div className="mb-8">
            <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
              <span className="text-2xl font-serif italic">Rx</span>
              Medications
            </h3>
            <ul className="space-y-3">
              {prescriptionToPrint.medications.map((med, idx) => (
                <li key={idx} className="text-lg text-slate-800 pl-4 border-l-2 border-slate-300">
                  {med}
                </li>
              ))}
            </ul>
          </div>

          <div className="mb-12">
            <h3 className="text-xl font-bold text-slate-900 mb-2 border-b border-slate-200 pb-2">Instructions</h3>
            <p className="text-lg text-slate-800 whitespace-pre-wrap">{prescriptionToPrint.instructions}</p>
          </div>

          <div className="mt-16 pt-8 border-t border-slate-200 flex justify-between items-end">
            <div className="text-sm text-slate-500">
              <p>Generated by MediSense Pro AI Assistant</p>
              <p>Please verify dosages before dispensing.</p>
            </div>
            <div className="text-center">
              <div className="w-48 border-b border-slate-800 mb-2"></div>
              <p className="text-slate-800 font-medium">Doctor's Signature</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
