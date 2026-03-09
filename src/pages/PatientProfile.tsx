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
  Pill
} from "lucide-react";
import { generateReport, generatePrescription } from "../lib/gemini";

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { doctor, patients, updatePatient, addReport, reports, symptomHistory, prescriptions, addPrescription } = useStore();
  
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
  
  if (!patient) {
    return <div className="p-8 text-center text-slate-500">Patient not found</div>;
  }

  const patientReports = reports.filter(r => r.patientId === patient.id);
  const patientChecks = symptomHistory.filter(s => s.patientId === patient.id);
  const patientPrescriptions = prescriptions.filter(p => p.patientId === patient.id);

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

          <Card className="shadow-sm border-slate-200/60">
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

          <Card className="shadow-sm border-slate-200/60">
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
