import React, { useState, useEffect } from "react";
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
  HeartPulse,
  PlusCircle,
  History as HistoryIcon,
} from "lucide-react";
import { generateReport, generatePrescription, analyzeMedicalReport } from "../lib/gemini";
import { Vital, MedicationItem, Visit } from "../types";
import { collection, query, onSnapshot, orderBy, where } from "firebase/firestore";
import { db } from "../firebase";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    doctor,
    patients,
    updatePatient,
    addReport,
    reports,
    setReports,
    symptomHistory,
    prescriptions,
    setPrescriptions,
    addPrescription,
    analyzedReports,
    setAnalyzedReports,
    addAnalyzedReport,
    addVital,
    visits,
    setVisits
  } = useStore();
  
  const patient = patients.find((p) => p.id === id);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: patient?.name || "",
    age: patient?.age?.toString() || "",
    gender: patient?.gender || "Male",
    contact: patient?.contact || "",
    chiefComplaints: patient?.chiefComplaints || "",
    medicalHistory: patient?.medicalHistory || "",
    allergies: patient?.allergies || "",
  });
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingPrescription, setIsGeneratingPrescription] = useState(false);
  const [printingPrescriptionId, setPrintingPrescriptionId] = useState<string | null>(null);
  const [pendingReport, setPendingReport] = useState<{ content: string, diagnosis: string } | null>(null);
  const [pendingPrescription, setPendingPrescription] = useState<{ medications: MedicationItem[], instructions: string, diagnosis: string } | null>(null);
  
  const [isAnalyzingFile, setIsAnalyzingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"history" | "prescriptions" | "lab_reports" | "vitals">("history");
  const [editingPrescriptionId, setEditingPrescriptionId] = useState<string | null>(null);
  const [editPrescriptionData, setEditPrescriptionData] = useState<any>(null);
  
  // Vitals State
  const [localVitals, setLocalVitals] = useState<Vital[]>([]);
  const [savingVital, setSavingVital] = useState(false);
  const [vitalForm, setVitalForm] = useState({
    bpSys: "120", bpDia: "80", hr: 75, temp: 37.0, spo2: 98, bloodSugar: 100, weight: 70.0
  });

  // Fetch vitals from Firestore
  useEffect(() => {
    if (!patient) return;
    const vitalsRef = collection(db, "patients", patient.id, "vitals");
    const q = query(vitalsRef, orderBy("date", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const data: Vital[] = [];
      snapshot.forEach(doc => data.push(doc.data() as Vital));
      setLocalVitals(data);
    });
    return () => unsub();
  }, [patient?.id]);

  // Fetch visits from Firestore
  useEffect(() => {
    if (!patient) return;
    const visitsRef = collection(db, "visits");
    const q = query(visitsRef, where("patientId", "==", patient.id), orderBy("date", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const data: Visit[] = [];
      snapshot.forEach(doc => data.push(doc.data() as Visit));
      setVisits(data);
    });
    return () => unsub();
  }, [patient?.id]);

  // Fetch prescriptions from Firestore
  useEffect(() => {
    if (!patient) return;
    const q = query(
      collection(db, "patients", patient.id, "prescriptions"),
      orderBy("date", "desc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((doc) => data.push(doc.data()));
      setPrescriptions(data);
    });
    return () => unsub();
  }, [patient?.id]);

  // Fetch reports from Firestore
  useEffect(() => {
    if (!patient) return;
    const q = query(
      collection(db, "patients", patient.id, "reports"),
      orderBy("date", "desc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((doc) => data.push(doc.data()));
      setReports(data);
    });
    return () => unsub();
  }, [patient?.id]);

  // Fetch analyzed reports from Firestore
  useEffect(() => {
    if (!patient) return;
    const q = query(
      collection(db, "patients", patient.id, "analyzedReports"),
      orderBy("uploadDate", "desc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((doc) => data.push(doc.data()));
      setAnalyzedReports(data);
    });
    return () => unsub();
  }, [patient?.id]);

  if (!patient) {
    return <div className="p-8 text-center text-slate-500">Patient not found</div>;
  }

  const patientReports = reports.filter(r => r.patientId === patient.id);
  const patientChecks = symptomHistory.filter(s => s.patientId === patient.id);
  const patientPrescriptions = prescriptions.filter(p => p.patientId === patient.id);
  const patientAnalyzedReports = analyzedReports?.filter(r => r.patientId === patient.id) || [];

  const handleSave = () => {
    updatePatient(patient.id, {
      name: formData.name,
      age: parseInt(formData.age) || patient.age,
      gender: formData.gender,
      contact: formData.contact,
      chiefComplaints: formData.chiefComplaints,
      medicalHistory: formData.medicalHistory,
      allergies: formData.allergies,
    });
    setIsEditing(false);
  };

  const patientVisits = visits.filter(v => v.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      const latestVisit = patientVisits[0];

      if (latestVisit) {
        // Use saved visit data — no AI call needed
        const soap = latestVisit.soapNote;
        const reportContent = [
          `CLINICAL REPORT — ${patient.name} (MRN: ${patient.mrn})`,
          `Date: ${new Date(latestVisit.date).toLocaleString()}`,
          `Age/Gender: ${patient.age} / ${patient.gender}`,
          `Diagnosis: ${latestVisit.diagnosis}`,
          `Risk Score: ${latestVisit.riskScore}/100 (${latestVisit.severity})`,
          ``,
          `=== CLINICAL SUMMARY ===`,
          latestVisit.clinicalSummary,
          ``,
          `=== SOAP NOTE ===`,
          `SUBJECTIVE:`,
          soap?.Subjective || 'N/A',
          ``,
          `OBJECTIVE:`,
          soap?.Objective || 'N/A',
          ``,
          `ASSESSMENT:`,
          soap?.Assessment || 'N/A',
          ``,
          `PLAN:`,
          soap?.Plan || 'N/A',
          ``,
          latestVisit.redFlags?.length > 0 ? `=== RED FLAGS ===\n${latestVisit.redFlags.join('\n')}` : '',
          ``,
          latestVisit.suggestedInvestigations?.length > 0 ? `=== SUGGESTED INVESTIGATIONS ===\n${latestVisit.suggestedInvestigations.map(inv => `• ${inv.test} (${inv.priority}): ${inv.reason}`).join('\n')}` : '',
          ``,
          `=== PATIENT EDUCATION ===`,
          latestVisit.patientEducationNote || 'N/A',
          ``,
          `---`,
          `Generated from saved visit data by MediSense Pro.`,
          `This is a documentation aid. Final clinical decision belongs to the treating physician.`
        ].filter(Boolean).join('\n');

        setPendingReport({ content: reportContent, diagnosis: latestVisit.diagnosis });
      } else {
        // Fallback: use AI if no visit data
        const recentCheck = patientChecks[0];
        const diagnosis = recentCheck ? recentCheck.prediction?.differentialChecklist?.[0]?.condition || "Pending Evaluation" : "Pending Evaluation";
        const reportContent = await generateReport({
          name: patient.name, age: patient.age, gender: patient.gender,
          chiefComplaints: formData.chiefComplaints, medicalHistory: formData.medicalHistory,
          allergies: formData.allergies, recentSymptoms: recentCheck?.symptoms || "None recorded",
          diagnosis
        });
        setPendingReport({ content: reportContent, diagnosis });
      }
      setActiveTab("history");
    } catch (error) {
      console.error("Failed to generate report", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveReport = async () => {
    if (!pendingReport) return;
    try {
      await addReport({
        id: Date.now().toString(),
        patientId: patient.id,
        date: new Date().toISOString(),
        content: pendingReport.content,
        diagnosis: pendingReport.diagnosis,
        doctorId: doctor?.id || ""
      } as any);
      setPendingReport(null);
    } catch (error) {
      console.error("Failed to save report:", error);
    }
  };

  const handleGeneratePrescription = async () => {
    setIsGeneratingPrescription(true);
    try {
      const latestVisit = patientVisits[0];

      if (latestVisit && latestVisit.prescriptionSuggestions?.length > 0) {
        // Use saved visit prescription suggestions — no AI call needed
        const medications = latestVisit.prescriptionSuggestions.map(med => ({
          name: med.genericName,
          dosage: med.dosage,
          frequency: med.frequency,
          duration: med.duration,
          instructions: ""
        }));
        setPendingPrescription({
          medications,
          instructions: latestVisit.patientEducationNote || "Follow up as advised.",
          diagnosis: latestVisit.diagnosis
        });
      } else {
        // Fallback: use AI if no visit data
        const recentCheck = patientChecks[0];
        const diagnosis = recentCheck ? recentCheck.prediction?.differentialChecklist?.[0]?.condition || "Pending Evaluation" : "Pending Evaluation";
        const prescriptionData = await generatePrescription({
          name: patient.name, age: patient.age, gender: patient.gender,
          allergies: formData.allergies, diagnosis
        });
        setPendingPrescription({
          medications: prescriptionData.medications,
          instructions: prescriptionData.instructions,
          diagnosis
        });
      }
      setActiveTab("prescriptions");
    } catch (error) {
      console.error("Failed to generate prescription", error);
    } finally {
      setIsGeneratingPrescription(false);
    }
  };

  const handleSavePrescription = async () => {
    if (!pendingPrescription) return;
    try {
      await addPrescription({
        id: Date.now().toString(),
        patientId: patient.id,
        date: new Date().toISOString(),
        medications: pendingPrescription.medications,
        instructions: pendingPrescription.instructions,
        diagnosis: pendingPrescription.diagnosis,
        notes: "",
        doctorId: doctor?.id || ""
      } as any);
      setPendingPrescription(null);
    } catch (error) {
      console.error("Failed to save prescription:", error);
    }
  };

  const handleSaveVital = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVital(true);
    try {
      const newVital: Vital = {
        id: Date.now().toString(),
        patientId: patient.id,
        date: new Date().toISOString(),
        bp: `${vitalForm.bpSys}/${vitalForm.bpDia}`,
        hr: Number(vitalForm.hr),
        temp: Number(vitalForm.temp),
        spo2: Number(vitalForm.spo2),
        bloodSugar: Number(vitalForm.bloodSugar),
        weight: Number(vitalForm.weight)
      };
      await addVital(newVital);
      setVitalForm({ bpSys: "120", bpDia: "80", hr: 75, temp: 37.0, spo2: 98, bloodSugar: 100, weight: 70.0 });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingVital(false);
    }
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    
    doc.setFontSize(22);
    doc.setTextColor(15, 118, 110);
    doc.text("MediSense Pro - Comprehensive Clinical Report", 14, 22);
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Patient: ${patient.name} (MRN: ${patient.mrn})`, 14, 32);
    doc.text(`Age/Gender: ${patient.age} / ${patient.gender}`, 14, 38);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 44);
    
    doc.setFontSize(14);
    doc.setTextColor(15, 118, 110);
    doc.text("Clinical History", 14, 54);
    doc.setFontSize(11);
    doc.setTextColor(0,0,0);
    doc.text(`Chief Complaints: ${patient.chiefComplaints || 'None'}`, 14, 62);
    doc.text(`Medical History: ${patient.medicalHistory || 'None'}`, 14, 68);
    doc.text(`Allergies: ${patient.allergies || 'None'}`, 14, 74);
    
    let currentY = 84;
    
    if (localVitals.length > 0) {
      doc.setFontSize(14);
      doc.setTextColor(15, 118, 110);
      doc.text("Recent Vitals", 14, currentY);
      currentY += 5;
      
      const vitalsData = localVitals.slice(0, 5).map(v => [
        new Date(v.date).toLocaleDateString(),
        v.bp,
        v.hr.toString(),
        v.temp.toString(),
        v.spo2.toString(),
        v.bloodSugar.toString(),
        v.weight.toString()
      ]);
      
      autoTable(doc, {
        startY: currentY,
        head: [['Date', 'BP', 'HR', 'Temp(°C)', 'SpO2(%)', 'Sugar', 'Weight(kg)']],
        body: vitalsData,
        theme: 'striped',
        headStyles: { fillColor: [15, 118, 110] }
      });
      currentY = (doc as any).lastAutoTable.finalY + 15;
    }
    
    const latestCheck = patientChecks[0];
    if (latestCheck && latestCheck.prediction) {
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      
      doc.setFontSize(14);
      doc.setTextColor(15, 118, 110);
      doc.text("Latest AI Clinical Analysis", 14, currentY);
      currentY += 8;
      
      doc.setFontSize(11);
      doc.setTextColor(0,0,0);
      const splitSummary = doc.splitTextToSize(`Summary: ${latestCheck.prediction.clinicalSummary || 'N/A'}`, 180);
      doc.text(splitSummary, 14, currentY);
      currentY += splitSummary.length * 5 + 5;
      
      const soap = latestCheck.prediction.soapNote;
      if (soap && soap.Subjective) {
         const soapData = [
           ['Subjective', soap.Subjective],
           ['Objective', soap.Objective],
           ['Assessment', soap.Assessment],
           ['Plan', soap.Plan]
         ];
         autoTable(doc, {
           startY: currentY,
           body: soapData,
           theme: 'grid',
           columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30 } }
         });
         currentY = (doc as any).lastAutoTable.finalY + 15;
      }
    }
    
    const latestPrescription = patientPrescriptions[0];
    if (latestPrescription) {
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      
      doc.setFontSize(14);
      doc.setTextColor(15, 118, 110);
      doc.text("Latest Prescription", 14, currentY);
      currentY += 8;
      
      doc.setFontSize(11);
      doc.setTextColor(0,0,0);
      doc.text(`Diagnosis: ${latestPrescription.diagnosis}`, 14, currentY);
      currentY += 8;
      
      const medsData = latestPrescription.medications.map((m: MedicationItem) => [
        m.name,
        m.dosage,
        m.frequency,
        m.duration
      ]);
      autoTable(doc, {
        startY: currentY,
        head: [['Medication', 'Dosage', 'Freq', 'Dur']],
        body: medsData,
        theme: 'plain',
      });
      currentY = (doc as any).lastAutoTable.finalY + 5;
      
      const splitInstructions = doc.splitTextToSize(`Instructions: ${latestPrescription.instructions}`, 180);
      doc.text(splitInstructions, 14, currentY);
    }
    
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text("Generated by MediSense Pro. This is a documentation aid, not a final clinical decision.", 14, 285);
    
    doc.save(`MediSense_Report_${patient.name.replace(/\s+/g, '_')}.pdf`);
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
        recommendations: analyzedData.recommendations,
        doctorId: ""
      };

      await addAnalyzedReport(newAnalyzedReport as any);
      setActiveTab("lab_reports");
      
    } catch (error: any) {
      console.error("Report Analysis Error:", error);
      setUploadError(error.message || "Failed to analyze report.");
    } finally {
      setIsAnalyzingFile(false);
      e.target.value = '';
    }
  };

  const prescriptionToPrint = prescriptions.find(p => p.id === printingPrescriptionId);

  // Vitals helper functions
  const checkAbnormal = (type: string, value: number, bp?: string) => {
    if (type === "bp" && bp) {
      const [sys, dia] = bp.split("/").map(Number);
      return sys > 140 || sys < 90 || dia > 90 || dia < 60;
    }
    switch (type) {
      case "hr": return value > 100 || value < 60;
      case "temp": return value > 37.5 || value < 36.0;
      case "spo2": return value < 95;
      case "bloodSugar": return value > 140 || value < 70;
      default: return false;
    }
  };

  // Recharts data processing
  const chartData = [...localVitals]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-5)
    .map(v => ({
      date: new Date(v.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      HR: v.hr,
      SpO2: v.spo2,
      Temp: v.temp,
      Sugar: v.bloodSugar,
      sys: Number(v.bp.split('/')[0]) || 120,
      dia: Number(v.bp.split('/')[1]) || 80
    }));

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
              <div className="grid grid-cols-2 gap-2 items-center">
                <div className="text-slate-500">Name:</div>
                {isEditing ? (
                  <Input className="h-8 text-sm" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                ) : (
                  <div className="font-medium">{patient.name}</div>
                )}
                <div className="text-slate-500">MRN:</div>
                <div className="font-mono">{patient.mrn}</div>
                <div className="text-slate-500">Contact:</div>
                {isEditing ? (
                  <Input className="h-8 text-sm" value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} placeholder="+91 9876543210" />
                ) : (
                  <div>{patient.contact || "N/A"}</div>
                )}
                <div className="text-slate-500">Age:</div>
                {isEditing ? (
                  <Input className="h-8 text-sm" type="number" value={formData.age} onChange={e => setFormData({...formData, age: e.target.value})} />
                ) : (
                  <div>{patient.age}</div>
                )}
                <div className="text-slate-500">Gender:</div>
                {isEditing ? (
                  <select
                    className="flex h-8 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                    value={formData.gender}
                    onChange={e => setFormData({...formData, gender: e.target.value})}
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                ) : (
                  <div>{patient.gender}</div>
                )}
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
                onClick={() => navigate("/symptom-checker", { state: { initialSymptoms: patient.chiefComplaints }})}
                className="w-full justify-start bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200"
              >
                <Stethoscope className="mr-2 h-4 w-4" />
                New Clinical Analysis
              </Button>
              <Button 
                onClick={handleExportPDF}
                className="w-full justify-start mt-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
              >
                <FileText className="mr-2 h-4 w-4" />
                Export Complete PDF
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="w-full md:w-2/3 space-y-6">
          {/* Custom Tabs Navigation */}
          <div className="flex space-x-2 border-b border-slate-200 overflow-x-auto">
            <button
              onClick={() => setActiveTab("history")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative whitespace-nowrap ${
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
              className={`px-4 py-2 text-sm font-medium transition-colors relative whitespace-nowrap ${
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
              className={`px-4 py-2 text-sm font-medium transition-colors relative whitespace-nowrap ${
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
            <button
              onClick={() => setActiveTab("vitals")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative whitespace-nowrap ${
                activeTab === "vitals"
                  ? "text-rose-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <span className="flex items-center gap-1.5"><HeartPulse size={16}/> Vitals</span>
              {activeTab === "vitals" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-600 rounded-t-full" />
              )}
            </button>
          </div>

          {activeTab === "history" && pendingReport && (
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

          {activeTab === "prescriptions" && pendingPrescription && (
            <Card className="shadow-sm border-emerald-200/60 bg-emerald-50/30">
              <CardHeader className="pb-4 border-b border-emerald-100">
                <CardTitle className="text-lg text-emerald-800">Review Generated Prescription</CardTitle>
                <CardDescription>Edit the prescription details before saving.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto p-2 border border-emerald-100 rounded-md bg-white">
                    {pendingPrescription.medications.map((med, idx) => (
                      <div key={idx} className="flex gap-2 items-center bg-emerald-50/50 p-2 rounded border border-emerald-100">
                        <Input 
                          className="h-8 text-xs flex-1" 
                          value={med.name} 
                          onChange={e => {
                            const newMeds = [...pendingPrescription.medications];
                            newMeds[idx].name = e.target.value;
                            setPendingPrescription({...pendingPrescription, medications: newMeds});
                          }}
                        />
                        <Input 
                          className="h-8 text-xs w-20" 
                          value={med.dosage} 
                          onChange={e => {
                            const newMeds = [...pendingPrescription.medications];
                            newMeds[idx].dosage = e.target.value;
                            setPendingPrescription({...pendingPrescription, medications: newMeds});
                          }}
                        />
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0 text-red-500"
                          onClick={() => {
                            const newMeds = pendingPrescription.medications.filter((_, i) => i !== idx);
                            setPendingPrescription({...pendingPrescription, medications: newMeds});
                          }}
                        >
                          <PlusCircle size={14} className="rotate-45" />
                        </Button>
                      </div>
                    ))}
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full h-8 text-xs text-emerald-600 border border-dashed border-emerald-200"
                      onClick={() => {
                        setPendingPrescription({
                          ...pendingPrescription,
                          medications: [...pendingPrescription.medications, { name: "", dosage: "", frequency: "1-0-1", duration: "5 days" }]
                        });
                      }}
                    >
                      <PlusCircle size={14} className="mr-1" /> Add Med
                    </Button>
                  </div>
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

          {/* HISTORY TAB - Clinical Timeline */}
          {activeTab === "history" && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
            <Card className="shadow-sm border-slate-200/60">
              <CardHeader className="pb-4 border-b border-slate-100">
                <CardTitle className="text-lg">Clinical Timeline</CardTitle>
                <CardDescription>Comprehensive history of visits from Firestore.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {patientVisits.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                    <HistoryIcon className="mx-auto h-10 w-10 text-slate-300 mb-3" />
                    <p className="font-medium">No clinical history found</p>
                    <p className="text-sm mt-1">Visit history will appear here after clinical analysis.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {patientVisits.map((visit) => (
                      <div key={visit.id} className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md hover:border-slate-300">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                          <time className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-100 uppercase tracking-wider">
                            {new Date(visit.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </time>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${visit.severity === 'High' ? 'text-red-700 bg-red-50 border-red-100' : visit.severity === 'Medium' ? 'text-yellow-700 bg-yellow-50 border-yellow-100' : 'text-green-700 bg-green-50 border-green-100'}`}>
                              {visit.severity}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border text-blue-700 bg-blue-50 border-blue-100">
                              Risk: {visit.riskScore}/100
                            </span>
                          </div>
                        </div>
                        <div className="text-slate-900 font-bold text-lg mb-2 flex items-center gap-2">
                          <Stethoscope className="w-5 h-5 text-teal-600 shrink-0" />
                          {visit.diagnosis}
                        </div>
                        <p className="text-sm text-slate-600 mb-3 leading-relaxed">{visit.clinicalSummary}</p>
                        <div className="flex flex-wrap gap-1 mb-3">
                          {visit.symptoms.split(',').map((s: string, i: number) => (
                            <span key={i} className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                              {s.trim()}
                            </span>
                          ))}
                        </div>
                        {visit.redFlags?.length > 0 && (
                          <div className="mb-3 p-2 bg-red-50 border border-red-100 rounded-lg">
                            <h5 className="text-xs font-bold text-red-800 mb-1 flex items-center gap-1"><AlertTriangle size={12} /> Red Flags</h5>
                            <ul className="list-disc pl-4 text-xs text-red-700 space-y-0.5">
                              {visit.redFlags.map((flag, idx) => <li key={idx}>{flag}</li>)}
                            </ul>
                          </div>
                        )}
                        {visit.soapNote && (
                          <div className="grid grid-cols-2 gap-2 mt-3">
                            <div className="bg-slate-50 p-2 rounded border border-slate-100">
                              <h6 className="text-[10px] font-bold text-slate-500 uppercase">Subjective</h6>
                              <p className="text-xs text-slate-700 line-clamp-2">{visit.soapNote.Subjective}</p>
                            </div>
                            <div className="bg-slate-50 p-2 rounded border border-slate-100">
                              <h6 className="text-[10px] font-bold text-slate-500 uppercase">Assessment</h6>
                              <p className="text-xs text-slate-700 line-clamp-2">{visit.soapNote.Assessment}</p>
                            </div>
                            <div className="bg-slate-50 p-2 rounded border border-slate-100">
                              <h6 className="text-[10px] font-bold text-slate-500 uppercase">Objective</h6>
                              <p className="text-xs text-slate-700 line-clamp-2">{visit.soapNote.Objective}</p>
                            </div>
                            <div className="bg-slate-50 p-2 rounded border border-slate-100">
                              <h6 className="text-[10px] font-bold text-slate-500 uppercase">Plan</h6>
                              <p className="text-xs text-slate-700 line-clamp-2">{visit.soapNote.Plan}</p>
                            </div>
                          </div>
                        )}
                        {visit.suggestedInvestigations?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {visit.suggestedInvestigations.map((inv, idx) => (
                              <span key={idx} className={`text-[10px] px-2 py-0.5 rounded border ${inv.priority === 'High' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                                {inv.test}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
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
                            <li key={idx} className="flex justify-between items-center pr-4">
                              <span className="font-medium text-slate-900">{med.name}</span>
                              <span className="text-slate-500 text-xs">{med.dosage} • {med.frequency}</span>
                            </li>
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
                           <div>
                             <h4 className="text-sm font-semibold text-slate-900 mb-2 uppercase tracking-wide">AI Summary</h4>
                             <p className="text-slate-700 bg-indigo-50/50 p-4 border border-indigo-100 rounded-lg text-sm leading-relaxed">
                               {report.summary}
                             </p>
                           </div>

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

          {/* VITALS TAB */}
          {activeTab === "vitals" && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              
              {/* Add Vital Form */}
              <Card className="shadow-sm border-rose-200/60 bg-white">
                <CardHeader className="bg-rose-50/50 pb-4 border-b border-rose-100">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2 text-rose-900">
                      <PlusCircle size={20} className="text-rose-600" />
                      Log New Vitals
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-5">
                  <form onSubmit={handleSaveVital} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase">BP (Sys/Dia)</label>
                      <div className="flex items-center gap-1 mt-1">
                        <Input value={vitalForm.bpSys} onChange={(e) => setVitalForm({...vitalForm, bpSys: e.target.value})} className="h-9 px-2 text-center" placeholder="120" />
                        <span className="text-slate-400">/</span>
                        <Input value={vitalForm.bpDia} onChange={(e) => setVitalForm({...vitalForm, bpDia: e.target.value})} className="h-9 px-2 text-center" placeholder="80" />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase">Heart Rate</label>
                      <Input type="number" value={vitalForm.hr} onChange={(e) => setVitalForm({...vitalForm, hr: e.target.value as any})} className="h-9 mt-1" placeholder="bpm" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase">Temp (°C)</label>
                      <Input type="number" step="0.1" value={vitalForm.temp} onChange={(e) => setVitalForm({...vitalForm, temp: e.target.value as any})} className="h-9 mt-1" placeholder="°C" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase">SpO2 (%)</label>
                      <Input type="number" value={vitalForm.spo2} onChange={(e) => setVitalForm({...vitalForm, spo2: e.target.value as any})} className="h-9 mt-1" placeholder="%" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase">Sugar (mg/dL)</label>
                      <Input type="number" value={vitalForm.bloodSugar} onChange={(e) => setVitalForm({...vitalForm, bloodSugar: e.target.value as any})} className="h-9 mt-1" placeholder="mg/dL" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase">Weight (kg)</label>
                      <Input type="number" step="0.1" value={vitalForm.weight} onChange={(e) => setVitalForm({...vitalForm, weight: e.target.value as any})} className="h-9 mt-1" placeholder="kg" />
                    </div>
                    <div className="col-span-2 flex items-end">
                      <Button type="submit" disabled={savingVital} className="w-full bg-rose-600 hover:bg-rose-700 h-9">
                        {savingVital ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Save className="h-4 w-4 mr-2" />} Save Vitals
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Vitals Trend Chart (Last 5 visits) */}
              {localVitals.length > 0 && (
                <Card className="shadow-sm border-slate-200/60 p-4">
                  <h3 className="text-md font-bold text-slate-800 mb-4 flex items-center gap-2">
                     <Activity size={18} className="text-purple-600" /> Trend Analysis (Last 5 Visits)
                  </h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{fontSize: 12}} />
                        <YAxis tick={{fontSize: 12}} />
                        <Tooltip />
                        <Legend wrapperStyle={{fontSize: 12}} />
                        <Line type="monotone" dataKey="sys" stroke="#ef4444" strokeWidth={2} name="BP Sys" />
                        <Line type="monotone" dataKey="dia" stroke="#f97316" strokeWidth={2} name="BP Dia" />
                        <Line type="monotone" dataKey="HR" stroke="#8b5cf6" strokeWidth={2} name="Heart Rate" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              {/* Timeline Table */}
              <Card className="shadow-sm border-slate-200/60 overflow-hidden">
                <CardHeader className="bg-slate-50/50 pb-4 border-b border-slate-100">
                  <CardTitle className="text-lg text-slate-800">Vitals History</CardTitle>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-medium">Date & Time</th>
                        <th className="px-4 py-3 font-medium">BP</th>
                        <th className="px-4 py-3 font-medium">HR</th>
                        <th className="px-4 py-3 font-medium">Temp</th>
                        <th className="px-4 py-3 font-medium">SpO2</th>
                        <th className="px-4 py-3 font-medium">Sugar</th>
                        <th className="px-4 py-3 font-medium">Weight</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {localVitals.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                            No vitals recorded yet.
                          </td>
                        </tr>
                      ) : (
                        localVitals.map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 text-slate-700">{new Date(v.date).toLocaleString(undefined, {dateStyle: 'short', timeStyle: 'short'})}</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('bp', 0, v.bp) ? 'text-red-700 bg-red-50' : 'text-slate-800'}`}>{v.bp}</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('hr', v.hr) ? 'text-red-700 bg-red-50' : 'text-slate-800'}`}>{v.hr}</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('temp', v.temp) ? 'text-red-700 bg-red-50' : 'text-slate-800'}`}>{v.temp} °C</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('spo2', v.spo2) ? 'text-red-700 bg-red-50' : 'text-slate-800'}`}>{v.spo2} %</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('bloodSugar', v.bloodSugar) ? 'text-red-700 bg-red-50' : 'text-slate-800'}`}>{v.bloodSugar}</td>
                            <td className="px-4 py-3 text-slate-700">{v.weight} kg</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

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
            <ul className="space-y-4">
              {prescriptionToPrint.medications.map((med, idx) => (
                <li key={idx} className="pl-4 border-l-4 border-slate-800">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xl font-bold text-slate-900">{med.name}</span>
                    <span className="text-lg font-semibold text-slate-700">{med.dosage}</span>
                  </div>
                  <div className="text-slate-600 mt-1 flex gap-4">
                    <span>Freq: {med.frequency}</span>
                    <span>Dur: {med.duration}</span>
                  </div>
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
