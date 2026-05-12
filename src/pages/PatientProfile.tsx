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
  Trash2,
} from "lucide-react";
import { generateReport, generatePrescription, analyzeMedicalReport } from "../lib/gemini";
import { Vital, MedicationItem, Visit } from "../types";
import { collection, query, onSnapshot, orderBy, where } from "firebase/firestore";
import { db } from "../firebase";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const formatClinicalDate = (dateStr: string) => {
  if (!dateStr) return 'N/A';
  try {
    const date = new Date(dateStr);
    const day = date.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  } catch (e) {
    return dateStr;
  }
};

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
  const [isSavingPrescription, setIsSavingPrescription] = useState(false);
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
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Vital));
      setLocalVitals(data);
    });
    return () => unsub();
  }, [patient?.id]);

  // (Redundant listeners for visits, prescriptions, reports, and analyzedReports removed. 
  //  App.tsx already populates the global store for these via doctor-level listeners.)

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
    setIsSavingPrescription(true);
    try {
      await addPrescription({
        id: Date.now().toString(),
        patientId: patient.id,
        date: new Date().toISOString(),
        medications: pendingPrescription.medications,
        instructions: pendingPrescription.instructions,
        diagnosis: pendingPrescription.diagnosis,
        doctorId: doctor?.id || ""
      } as any);
      setPendingPrescription(null);
    } catch (error) {
      console.error("Failed to save prescription:", error);
    } finally {
      setIsSavingPrescription(false);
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

  const handleExportPDF = (specificVisit?: Visit) => {
    if (!patient) return;
    const latestVisit = specificVisit || patientVisits[0];
    const latestCheck = !specificVisit ? patientChecks[0] : null;
    const latestPrescription = specificVisit 
      ? patientPrescriptions.find(p => p.visitId === specificVisit.id) || patientPrescriptions[0]
      : patientPrescriptions[0];

    const doc = new jsPDF();
    const primaryColor = [15, 118, 110]; // Teal-600
    const secondaryColor = [71, 85, 105]; // Slate-600
    const textColor = [31, 41, 55]; // Gray-800
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont(undefined, 'bold');
    doc.text("MediSense Pro", 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.setFont(undefined, 'normal');
    doc.text("Advanced Clinical Documentation System", 14, 28);
    
    // Horizontal Line
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 32, 196, 32);
    
    // Patient Information Block
    doc.setFontSize(12);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.setFont(undefined, 'bold');
    doc.text("PATIENT CLINICAL SUMMARY", 14, 42);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Patient Name: ${patient.name}`, 14, 50);
    doc.text(`MRN: ${patient.mrn}`, 14, 56);
    doc.text(`Age/Gender: ${patient.age} / ${patient.gender}`, 110, 50);
    doc.text(`Report Date: ${formatClinicalDate(new Date().toISOString())}`, 110, 56);
    
    doc.setFont(undefined, 'bold');
    doc.text("Clinical Context:", 14, 66);
    doc.setFont(undefined, 'normal');
    
    const drawWrappedText = (label: string, text: string, y: number) => {
      const fullText = `${label}:`;
      doc.setFont(undefined, 'bold');
      doc.text(fullText, 14, y);
      doc.setFont(undefined, 'normal');
      
      let content = text;
      // If Chief Complaints are missing, try to use symptoms
      if (label === "Chief Complaints" && (text.toLowerCase().includes("none") || text.length < 2)) {
        content = latestCheck?.prediction?.soapNote?.Subjective || latestCheck?.symptoms || 'Not recorded';
      }

      const lines = content.split(/[,\n]/).map(s => s.trim()).filter(s => s.length > 0);
      let currentY = y + 6;
      
      lines.forEach(line => {
        let bulletLine = line;
        if (!bulletLine.startsWith('•')) bulletLine = `• ${bulletLine}`;
        const split = doc.splitTextToSize(bulletLine, 175);
        doc.text(split, 20, currentY);
        currentY += (split.length * 5);
      });
      
      return currentY + 2;
    };

    let contextY = 72;
    contextY = drawWrappedText("Chief Complaints", patient.chiefComplaints || 'None reported', contextY);
    contextY = drawWrappedText("History", patient.medicalHistory || 'No significant history', contextY);
    contextY = drawWrappedText("Allergies", patient.allergies || 'No known allergies', contextY);
    
    let currentY = contextY + 4;
    
    // Vitals Section (Present Date Only)
    if (localVitals.length > 0) {
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("CURRENT VITALS", 14, currentY);
      currentY += 6;
      
      const latestVital = localVitals[0];
      const vitalsData = [[
        formatClinicalDate(latestVital.date),
        latestVital.bp,
        `${latestVital.hr} bpm`,
        `${latestVital.temp}°C`,
        `${latestVital.spo2}%`,
        `${latestVital.bloodSugar} mg/dL`,
        `${latestVital.weight} kg`
      ]];
      
      autoTable(doc, {
        startY: currentY,
        head: [['Date', 'BP', 'HR', 'Temp', 'SpO2', 'Sugar', 'Weight']],
        body: vitalsData,
        theme: 'plain',
        headStyles: { fillColor: [248, 250, 252], textColor: primaryColor, fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: 14, right: 14 }
      });
      currentY = (doc as any).lastAutoTable.finalY + 12;
    }

    if (latestVisit) {
      if (currentY > 240) { doc.addPage(); currentY = 20; }
      
      // Clinical Summary
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("CLINICAL SUMMARY", 14, currentY);
      currentY += 8;
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      
      const summaryText = latestVisit.clinicalSummary || 'Clinical evaluation in progress.';
      const summaryLines = summaryText.split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2);
      summaryLines.forEach(line => {
        let text = line;
        if (!text.startsWith('•')) text = `• ${text}`;
        const split = doc.splitTextToSize(text, 180);
        doc.text(split, 14, currentY);
        currentY += split.length * 5;
      });
      currentY += 4;

      // Diagnosis Section
      doc.setFont(undefined, 'bold');
      doc.text(`Diagnosis: ${latestVisit.diagnosis}`, 14, currentY);
      currentY += 12;

      // SOAP Sections
      const soap = latestVisit.soapNote;
      if (soap) {
        const soapItems = [
          { label: "CLINICAL OBSERVATIONS", content: soap.Objective },
          { label: "ASSESSMENT", content: soap.Assessment },
          { label: "PLAN", content: soap.Plan }
        ];

        soapItems.forEach(item => {
          if (!item.content) return;
          if (currentY > 250) { doc.addPage(); currentY = 20; }
          
          doc.setFont(undefined, 'bold');
          doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
          doc.text(item.label, 14, currentY);
          currentY += 6;
          
          doc.setFont(undefined, 'normal');
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          
          const rawLines = item.content.split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2);
          rawLines.forEach(line => {
            let text = line;
            if (!text.startsWith('•') && !text.startsWith('-')) text = `• ${text}`;
            else if (text.startsWith('-')) text = `• ${text.substring(1).trim()}`;

            const splitContent = doc.splitTextToSize(text, 175);
            for (let i = 0; i < splitContent.length; i++) {
              if (currentY > 275) { doc.addPage(); currentY = 20; }
              doc.text(splitContent[i], 18, currentY);
              currentY += 5;
            }
          });
          currentY += 4;
        });
      }
    } 
    // Priority 2: Fallback to raw symptom check if no visit saved yet
    else if (latestCheck && latestCheck.prediction) {
      if (currentY > 240) { doc.addPage(); currentY = 20; }
      
      // Clinical Summary
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("CLINICAL SUMMARY", 14, currentY);
      currentY += 8;
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      
      const summaryText = latestCheck.prediction.clinicalSummary || 'Clinical evaluation in progress.';
      const summaryLines = summaryText.split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2);
      summaryLines.forEach(line => {
        let text = line;
        if (!text.startsWith('•')) text = `• ${text}`;
        const split = doc.splitTextToSize(text, 180);
        doc.text(split, 14, currentY);
        currentY += split.length * 5;
      });
      currentY += 4;

      // Diagnosis Section
      doc.setFont(undefined, 'bold');
      const diagnosisText = `Provisional Diagnosis: ${latestCheck.prediction.differentialChecklist?.[0]?.condition || 'Under evaluation'}`;
      doc.text(diagnosisText, 14, currentY);
      currentY += 12;
      
      // SOAP Sections
      const soap = latestCheck.prediction.soapNote;
      if (soap) {
        const soapItems = [
          { label: "CLINICAL OBSERVATIONS", content: soap.Objective },
          { label: "ASSESSMENT", content: soap.Assessment },
          { label: "PLAN", content: soap.Plan }
        ];

        soapItems.forEach(item => {
          if (!item.content) return;
          if (currentY > 250) { doc.addPage(); currentY = 20; }
          
          doc.setFont(undefined, 'bold');
          doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
          doc.text(item.label, 14, currentY);
          currentY += 6;
          
          doc.setFont(undefined, 'normal');
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          
          const rawLines = item.content.split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2);
          rawLines.forEach(line => {
            let text = line;
            if (!text.startsWith('•') && !text.startsWith('-')) text = `• ${text}`;
            else if (text.startsWith('-')) text = `• ${text.substring(1).trim()}`;
            
            const splitContent = doc.splitTextToSize(text, 175);
            for (let i = 0; i < splitContent.length; i++) {
              if (currentY > 275) { doc.addPage(); currentY = 20; }
              doc.text(splitContent[i], 18, currentY);
              currentY += 5;
            }
          });
          currentY += 4;
        });
      }
    }
    
    // Prescription Section
    if (latestPrescription) {
      if (currentY > 230) { doc.addPage(); currentY = 25; }
      else { currentY += 10; }
      
      doc.setFontSize(16);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("PRESCRIPTION (Rx)", 14, currentY);
      currentY += 12;
      
      // Diagnosis Label (Provisional vs Confirmed)
      doc.setFontSize(11);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      const diagnosisLabel = latestPrescription ? "Doctor-Confirmed Diagnosis" : "Provisional Diagnosis";
      doc.text(`${diagnosisLabel}: ${latestPrescription.diagnosis}`, 14, currentY);
      currentY += 15;
      
      // Medications Table or List
      latestPrescription.medications.forEach((m: MedicationItem, index: number) => {
        if (currentY > 250) { doc.addPage(); currentY = 25; }
        
        // Medicine Name in Bold
        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        doc.text(`${index + 1}. ${m.name.toUpperCase()}`, 14, currentY);
        currentY += 6;
        
        // Medication Details in separate lines for clarity
        doc.setFont(undefined, 'normal');
        doc.setFontSize(10);
        
        // Dosage
        doc.text(m.dosage, 20, currentY);
        currentY += 5;
        
        // Frequency & Duration
        doc.setFontSize(9);
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.text(`${m.frequency} — ${m.duration}`, 20, currentY);
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        currentY += 12; // Increased spacing between medications
      });

      if (latestPrescription.instructions) {
        if (currentY > 250) { doc.addPage(); currentY = 25; }
        currentY += 5;
        doc.setFont(undefined, 'bold');
        doc.text("Instructions:", 14, currentY);
        currentY += 6;
        doc.setFont(undefined, 'normal');
        const splitInstructions = doc.splitTextToSize(latestPrescription.instructions, 175);
        doc.text(splitInstructions, 14, currentY);
        currentY += (splitInstructions.length * 5);
      }
      
      // Digital Signature Placeholder
      doc.setFontSize(10);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text("Digitally Signed by:", 140, 260);
      doc.setFont(undefined, 'bold');
      doc.text(`Dr. ${doctor?.name || 'Medical Practitioner'}`, 140, 266);
      doc.setFont(undefined, 'normal');
      doc.text(`Reg No: ${doctor?.id?.substring(0, 8).toUpperCase() || 'REF-8821'}`, 140, 272);
    }
    
    // Footer on all pages
    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text("CONFIDENTIAL MEDICAL RECORD | MediSense Pro Documentation Aid", 14, 285);
      doc.text(`Page ${i} of ${totalPages}`, 180, 285);
      
      doc.setFontSize(7);
      doc.text("Disclaimer: AI-generated clinical insights are for physician support only and must be clinically correlated before final decision making.", 14, 290);
    }
    
    doc.save(`Clinical_Report_${patient.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`);
  };

  const handleExportFullRecordPDF = () => {
    try {
      if (!patient) return;
      const doc = new jsPDF();
      const primaryColor = [15, 118, 110]; // Teal-600
      const secondaryColor = [71, 85, 105]; // Slate-600
      const textColor = [30, 41, 59]; // Slate-800
      let currentY = 15;

      // --- PAGE 1: PATIENT OVERVIEW & CLINICAL HISTORY ---
      
      // Header
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, 210, 45, 'F');
      doc.setFontSize(22);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("MediSense Pro", 14, 20);
      doc.setFontSize(10);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.setFont(undefined, 'normal');
      doc.text("COMPLETE MEDICAL DOSSIER", 14, 26);
      doc.text(`MRN: ${patient.mrn}`, 14, 32);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 38);

      doc.setFontSize(14);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text((patient.name || "Unknown Patient").toUpperCase(), 120, 22);
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text(`Age/Gender: ${patient.age} / ${patient.gender}`, 120, 28);
      doc.text(`Contact: ${patient.contact || 'N/A'}`, 120, 34);
      doc.text(`Blood Group: ${patient.bloodGroup || 'N/A'}`, 120, 40);

      currentY = 55;

      // Patient Demographics Box
      doc.setDrawColor(226, 232, 240);
      doc.rect(14, currentY, 182, 25);
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text("PATIENT DEMOGRAPHICS", 18, currentY + 6);
      doc.setFont(undefined, 'normal');
      doc.text(`Address: ${patient.address || 'Not specified'}`, 18, currentY + 12);
      doc.text(`Medical History: ${patient.medicalHistory || 'None reported'}`, 18, currentY + 18);
      doc.text(`Allergies: ${patient.allergies || 'None reported'}`, 120, currentY + 18);
      currentY += 35;

      // Clinical History / Visit Timeline
      doc.setFontSize(14);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("CLINICAL HISTORY & VISIT TIMELINE", 14, currentY);
      currentY += 8;

      patientVisits.forEach((visit, index) => {
        if (currentY > 230) { doc.addPage(); currentY = 20; }
        
        doc.setFillColor(241, 245, 249);
        doc.rect(14, currentY, 182, 7, 'F');
        doc.setFontSize(10);
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFont(undefined, 'bold');
        doc.text(`${new Date(visit.date).toLocaleDateString()} — ${visit.diagnosis}`, 18, currentY + 5);
        currentY += 10;

        doc.setFontSize(9);
        doc.setFont(undefined, 'normal');
        const summaryText = visit.clinicalSummary || "No clinical summary recorded.";
        const summary = doc.splitTextToSize(`Visit Summary: ${summaryText}`, 175);
        doc.text(summary, 18, currentY);
        currentY += (summary.length * 4) + 6;
      });

      // Latest Assessment & Plan (Aggregated or from latest visit)
      const latestVisit = patientVisits[0];
      if (latestVisit && latestVisit.soapNote) {
        if (currentY > 200) { doc.addPage(); currentY = 20; }
        else { currentY += 5; }

        const sections = [
          { title: "ASSESSMENT", content: latestVisit.soapNote.Assessment, color: primaryColor },
          { title: "PLAN", content: latestVisit.soapNote.Plan, color: primaryColor }
        ];

        sections.forEach(sec => {
          if (!sec.content) return;
          doc.setFontSize(12);
          doc.setTextColor(sec.color[0], sec.color[1], sec.color[2]);
          doc.setFont(undefined, 'bold');
          doc.text(sec.title, 14, currentY);
          currentY += 6;
          
          doc.setFontSize(9);
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          doc.setFont(undefined, 'normal');
          
          // Robust bullet splitting: splits at newlines, sentence ends (avoiding e.g./i.e.), or before numbered items (1. 2.)
          const lines = (String(sec.content) || "")
            .split(/\n|(?<!\b[eEiI]\.[gG]|i\.e|Dr|Mr|Mrs|Ms)\.\s+(?=[A-Z])|\s+(?=\d+\.\s+)/)
            .map(l => l.trim().replace(/^\d+\.\s*/, '').replace(/\s+\d+$/, '')) // Remove leading/trailing numbers
            .filter(l => l.length > 2);

          lines.forEach(line => {
            if (currentY > 275) { doc.addPage(); currentY = 20; }
            const cleanedLine = cleanClinicalText(line);
            const text = cleanedLine.startsWith('•') ? cleanedLine : `• ${cleanedLine}`;
            const split = doc.splitTextToSize(text, 175);
            doc.text(split, 18, currentY);
            currentY += (split.length * 4);
          });
          currentY += 6;
        });
      }

      // --- PAGE 2: PRESCRIPTIONS, LABS, VITALS ---
      doc.addPage();
      currentY = 20;

      // Prescriptions Section
      doc.setFontSize(14);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("PRESCRIPTIONS", 14, currentY);
      currentY += 8;

      if (patientPrescriptions.length === 0) {
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.text("No active prescriptions recorded.", 14, currentY);
        currentY += 10;
      } else {
        patientPrescriptions.slice(0, 3).forEach(p => { // Show last 3 for brevity
          if (currentY > 250) { doc.addPage(); currentY = 20; }
          doc.setFontSize(10);
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          doc.setFont(undefined, 'bold');
          doc.text(`${new Date(p.date).toLocaleDateString()} — ${p.diagnosis || 'General Prescription'}`, 14, currentY);
          currentY += 5;
          
          p.medications.forEach(m => {
            doc.setFont(undefined, 'normal');
            doc.text(`• ${m.name} (${m.dosage}) — ${m.frequency} for ${m.duration}`, 20, currentY);
            currentY += 5;
          });
          currentY += 5;
        });
      }

      // Lab Analysis Summary
      currentY += 5;
      doc.setFontSize(14);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("LAB ANALYSIS SUMMARY", 14, currentY);
      currentY += 8;

      if (patientAnalyzedReports.length === 0) {
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        doc.text("No lab reports analyzed.", 14, currentY);
        currentY += 10;
      } else {
        patientAnalyzedReports.slice(0, 3).forEach(report => {
          doc.setFontSize(10);
          doc.setFont(undefined, 'bold');
          doc.text(`${report.fileName} (${new Date(report.uploadDate).toLocaleDateString()})`, 14, currentY);
          currentY += 5;
          doc.setFontSize(9);
          doc.setFont(undefined, 'normal');
          const summaryText = report.summary || "No summary available.";
          const summary = doc.splitTextToSize(summaryText, 175);
          doc.text(summary, 14, currentY);
          currentY += (summary.length * 4) + 5;
        });
      }

      // Abnormal Findings (Aggregated) - Table Form with character-spacing fix
      const allAbnormal = Array.from(new Set(patientAnalyzedReports.flatMap(r => r.extractedData.abnormalValues || [])));
      
      if (allAbnormal.length > 0) {
        currentY += 5;
        doc.setFontSize(12);
        doc.setTextColor(220, 38, 38); // Red
        doc.setFont(undefined, 'bold');
        doc.text("CONSOLIDATED ABNORMAL FINDINGS", 14, currentY);
        currentY += 5;

        autoTable(doc, {
          startY: currentY,
          head: [['CLINICAL ALERTS & ABNORMALITIES']],
          body: allAbnormal.map(val => [cleanClinicalText(val)]),
          theme: 'grid',
          headStyles: { fillColor: [220, 38, 38], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 10 },
          bodyStyles: { fontSize: 9, textColor: [153, 27, 27], fontStyle: 'bold' },
          margin: { left: 14, right: 14 },
          styles: { cellPadding: 3, lineColor: [252, 165, 165], lineWidth: 0.1 }
        });
        currentY = (doc as any).lastAutoTable.finalY + 10;
      }

      // Latest Vitals Table
      const latestVitals = localVitals[0];
      if (latestVitals) {
        currentY += 10;
        doc.setFontSize(12);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setFont(undefined, 'bold');
        doc.text("LATEST CLINICAL VITALS", 14, currentY);
        currentY += 5;

        autoTable(doc, {
          startY: currentY,
          head: [['Metric', 'Value', 'Date Recorded']],
          body: [
            ['Blood Pressure', latestVitals.bp, new Date(latestVitals.date).toLocaleDateString()],
            ['Heart Rate', `${latestVitals.hr} bpm`, new Date(latestVitals.date).toLocaleDateString()],
            ['SpO2', `${latestVitals.spo2}%`, new Date(latestVitals.date).toLocaleDateString()],
            ['Temperature', `${latestVitals.temp}°C`, new Date(latestVitals.date).toLocaleDateString()],
            ['Weight', `${latestVitals.weight} kg`, new Date(latestVitals.date).toLocaleDateString()]
          ],
          headStyles: { fillStyle: 'fill', fillColor: [15, 118, 110], fontSize: 9 },
          styles: { fontSize: 8, cellPadding: 2 },
          margin: { left: 14, right: 14 }
        });
        currentY = (doc as any).lastAutoTable.finalY + 20;
      }

      // Doctor Signature & Disclaimer
      if (currentY > 230) { doc.addPage(); currentY = 30; }
      
      doc.setDrawColor(200, 200, 200);
      doc.line(120, currentY + 15, 190, currentY + 15);
      doc.setFontSize(10);
      doc.text("Clinician Signature", 120, currentY + 20);
      doc.text(`Dr. ${doctor?.name || '________________'}`, 120, currentY + 25);

      currentY += 40;
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      const disclaimerText = "DISCLAIMER: This clinical dossier is a digital health record generated by MediSense Pro. AI-generated summaries and analyses are intended for decision support only and must be clinically correlated by a licensed medical professional. The final clinical responsibility rests with the signing physician.";
      const splitDisclaimer = doc.splitTextToSize(disclaimerText, 180);
      doc.text(splitDisclaimer, 14, currentY);

      // Page Numbers Footer
      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Page ${i} of ${totalPages}`, 180, 285);
      }

      doc.save(`MediSense_Record_${patient.name.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error("PDF Generation Error:", error);
      alert("Failed to generate PDF report. Please check the console for details.");
    }
  };

  const handlePrintPrescription = (prescriptionId: string) => {
    setPrintingPrescriptionId(prescriptionId);
    setTimeout(() => {
      window.print();
      setPrintingPrescriptionId(null);
    }, 100);
  };

  // Utility to clean clinical text from noise and weird formatting
  const cleanClinicalText = (str: string) => {
    if (!str) return "";
    let cleaned = String(str);
    
    // 1. Strict Whitelist: Only keep alphanumeric, spaces, and medical punctuation
    // This removes ALL '&', '*', and weird characters at once
    cleaned = cleaned.replace(/[^a-zA-Z0-9\s.,:/()\[\]%µ>-]/g, '');
    
    // 2. Fix spaced-out text (e.g., "T o t a l   W B C")
    const charsOnly = cleaned.replace(/\s/g, '');
    if (cleaned.length > 5 && cleaned.length > charsOnly.length * 1.5) {
      cleaned = cleaned.replace(/\s{2,}/g, ' __W__ ');
      cleaned = cleaned.replace(/([^\s])\s(?=[^\s])/g, '$1');
      cleaned = cleaned.replace(/__W__/g, ' ');
    }

    // 3. Final cleanup of any lingering symbols or artifacts
    cleaned = cleaned.replace(/¼/g, 'µ'); 
    
    return cleaned.replace(/\s\s+/g, ' ').trim();
  };

  const handleExportLabReportPDF = (report: AnalyzedReport) => {
    try {
      const doc = new jsPDF();
      const primaryColor = [15, 118, 110];
      const textColor = [30, 41, 59];
      const alertColor = [220, 38, 38];
      let currentY = 15;

      // Header
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, 210, 40, 'F');
      doc.setFontSize(22);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("MediSense Pro - Lab Analysis", 14, 20);
      
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.setFont(undefined, 'normal');
      doc.text(`Patient: ${patient?.name || 'N/A'} | MRN: ${patient?.mrn || 'N/A'}`, 14, 30);
      doc.text(`Report File: ${report.fileName} | Analyzed: ${new Date(report.uploadDate).toLocaleDateString()}`, 14, 36);

      currentY = 50;

      // Summary
      doc.setFontSize(12);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont(undefined, 'bold');
      doc.text("CLINICAL SUMMARY", 14, currentY);
      currentY += 6;
      doc.setFontSize(10);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.setFont(undefined, 'normal');
      const summaryText = cleanClinicalText(report.summary || "");
      const splitSummary = doc.splitTextToSize(summaryText, 180);
      doc.text(splitSummary, 14, currentY);
      currentY += (splitSummary.length * 5) + 10;

      // Abnormal Findings
      if (report.extractedData.abnormalValues && report.extractedData.abnormalValues.length > 0) {
        doc.setFillColor(254, 242, 242);
        doc.rect(14, currentY, 182, (report.extractedData.abnormalValues.length * 5) + 8, 'F');
        doc.setFontSize(11);
        doc.setTextColor(alertColor[0], alertColor[1], alertColor[2]);
        doc.setFont(undefined, 'bold');
        doc.text("ABNORMAL FINDINGS DETECTED", 18, currentY + 6);
        currentY += 12;
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        report.extractedData.abnormalValues.forEach((val: string) => {
          if (currentY > 275) { doc.addPage(); currentY = 20; }
          // Forced character cleaning at the last possible second
          const raw = cleanClinicalText(val || "");
          const finalStr = `• ${raw}`.replace(/&/g, '').replace(/Â/g, '').trim();
          doc.text(finalStr, 22, currentY);
          currentY += 5;
        });
        currentY += 10;
      }

      // Data Table
      const extractedTests = report.extractedData.extractedTests || [];
      let tableData = extractedTests.map((t: any) => [
        cleanClinicalText(t.testName),
        cleanClinicalText(t.result || "-"),
        cleanClinicalText(t.referenceRange || "-"),
        t.isAbnormal ? "ABNORMAL" : "Normal"
      ]);

      if (tableData.length > 0) {
        if (currentY > 230) { doc.addPage(); currentY = 20; }
        doc.setFontSize(12);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setFont(undefined, 'bold');
        doc.text("EXTRACTED LABORATORY DATA", 14, currentY);
        currentY += 5;

        autoTable(doc, {
          startY: currentY,
          head: [['TEST DESCRIPTION', 'RESULT', 'REFERENCE RANGE', 'STATUS']],
          body: tableData,
          headStyles: { fillStyle: 'fill', fillColor: [15, 118, 110], textColor: [255, 255, 255], fontSize: 9 },
          bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
          columnStyles: { 3: { fontStyle: 'bold' } },
          didParseCell: (data: any) => {
            if (data.section === 'body' && data.column.index === 3 && data.cell.raw === 'ABNORMAL') {
              data.cell.styles.textColor = [220, 38, 38];
            }
          },
          margin: { left: 14, right: 14 },
          styles: { cellPadding: 2.5 }
        });
        currentY = (doc as any).lastAutoTable.finalY + 12;
      }

      // Insights & Recommendations
      const sections = [
        { title: "CLINICAL INSIGHTS", content: report.insights, color: primaryColor },
        { title: "RECOMMENDATIONS", content: report.recommendations, color: primaryColor }
      ];

      sections.forEach(sec => {
        if (!sec.content) return;
        if (currentY > 250) { doc.addPage(); currentY = 20; }
        doc.setFontSize(11);
        doc.setTextColor(sec.color[0], sec.color[1], sec.color[2]);
        doc.setFont(undefined, 'bold');
        doc.text(sec.title, 14, currentY);
        currentY += 6;
        doc.setFontSize(10);
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFont(undefined, 'normal');
        
        const lines = String(sec.content).split(/[•\n]/).map((l: string) => l.trim()).filter((l: string) => l.length > 2);
        lines.forEach((line: string) => {
          if (currentY > 275) { doc.addPage(); currentY = 20; }
          const cleanedLine = cleanClinicalText(line);
          const bulletLine = `• ${cleanedLine.replace(/^•\s*/, '')}`;
          const splitLine = doc.splitTextToSize(bulletLine, 175);
          doc.text(splitLine, 18, currentY);
          currentY += (splitLine.length * 5);
        });
        currentY += 8;
      });

      // Signature Section
      if (currentY > 230) { doc.addPage(); currentY = 40; }
      else { currentY += 15; }

      doc.setDrawColor(200, 200, 200);
      // Lab Tech Line
      doc.line(14, currentY + 15, 84, currentY + 15);
      doc.setFontSize(10);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text("Lab Technician Signature", 14, currentY + 20);
      doc.setFontSize(8);
      doc.text("(Registered Medical Lab Tech)", 14, currentY + 24);

      // Doctor Line
      doc.line(126, currentY + 15, 196, currentY + 15);
      doc.setFontSize(10);
      doc.text("Authorizing Physician", 126, currentY + 20);
      doc.text(`Dr. ${doctor?.name || '________________'}`, 126, currentY + 25);

      doc.save(`LabReport_${patient?.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`);
    } catch (err) {
      console.error("Lab PDF Export Error:", err);
      alert("Failed to export lab report PDF.");
    }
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Patient Details */}
        <div className="lg:col-span-1 space-y-8">
          <Card>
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
                    <p className="mt-1 text-slate-900">{patient.chiefComplaints || "None recorded"}</p>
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
                    <p className="mt-1 text-slate-900">{patient.medicalHistory || "None recorded"}</p>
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
                    <p className="mt-1 text-slate-900">{patient.allergies || "None recorded"}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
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
                onClick={() => handleExportPDF()}
                className="w-full justify-start bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
              >
                <FileText className="mr-2 h-4 w-4" />
                Export Clinical Report
              </Button>
              <Button 
                onClick={handleExportFullRecordPDF}
                className="w-full justify-start mt-1 bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200"
              >
                <HistoryIcon size={18} className="mr-2 h-4 w-4" />
                Export Full Medical Record
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="w-full lg:col-span-2 space-y-6">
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
            <Card className="border-blue-200/60 bg-blue-50/30">
              <CardHeader className="pb-4 border-b border-blue-100">
                <CardTitle className="text-lg text-blue-900">Review Generated Report</CardTitle>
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
            <Card className="border-emerald-200/60 bg-emerald-50/30">
              <CardHeader className="pb-4 border-b border-emerald-100">
                <CardTitle className="text-lg text-emerald-900">Review Generated Prescription</CardTitle>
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
                  <label className="text-sm font-semibold text-emerald-900">Instructions</label>
                  <textarea
                    className="w-full mt-1 p-3 text-sm border border-emerald-200 rounded-md focus:ring-emerald-500 focus:border-emerald-500 min-h-[100px]"
                    value={pendingPrescription.instructions}
                    onChange={e => setPendingPrescription({ ...pendingPrescription, instructions: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setPendingPrescription(null)}>Cancel</Button>
                  <Button disabled={isSavingPrescription} onClick={handleSavePrescription} className="bg-emerald-600 hover:bg-emerald-700">
                    {isSavingPrescription ? "Saving..." : "Save Prescription"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* HISTORY TAB - Clinical Timeline */}
          {activeTab === "history" && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
            <Card>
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
                        <div className="text-slate-900 font-bold text-lg mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Stethoscope className="w-5 h-5 text-teal-600 shrink-0" />
                            {visit.diagnosis}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 text-[10px] border-teal-200 text-teal-700 hover:bg-teal-50"
                              onClick={() => handleExportPDF(visit)}
                            >
                              <FileText size={12} className="mr-1" /> Export PDF
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50"
                              onClick={() => {
                                if (window.confirm("Are you sure you want to delete this clinical report?")) {
                                  useStore.getState().deleteVisit(visit.id);
                                }
                              }}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </div>
                        <div className="mb-4">
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Clinical Summary</h5>
                          <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100/50">
                            <ul className="space-y-1">
                              {(visit.clinicalSummary || "Clinical evaluation in progress.").split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2).map((line, idx) => (
                                <li key={idx} className="text-sm text-slate-700 flex gap-2">
                                  <span className="text-teal-500 mt-1">•</span>
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1 mb-4">
                          {visit.symptoms.split(',').map((s: string, i: number) => (
                            <span key={i} className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                              {s.trim()}
                            </span>
                          ))}
                        </div>

                        {visit.redFlags?.length > 0 && (
                          <div className="mb-4 p-2.5 bg-red-50 border border-red-100 rounded-lg">
                            <h5 className="text-[10px] font-bold text-red-900 mb-1.5 flex items-center gap-1 uppercase tracking-widest"><AlertTriangle size={12} /> Red Flags</h5>
                            <ul className="list-disc pl-4 text-xs text-red-800 space-y-0.5">
                              {visit.redFlags.map((flag, idx) => <li key={idx}>{flag}</li>)}
                            </ul>
                          </div>
                        )}

                        {visit.soapNote && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                            <div className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm">
                              <h6 className="text-[9px] font-bold text-teal-600 uppercase tracking-widest mb-2">Observations</h6>
                              <ul className="space-y-1">
                                {(visit.soapNote.Objective || "Findings pending").split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2).slice(0, 3).map((line, idx) => (
                                  <li key={idx} className="text-[11px] text-slate-700 flex gap-1.5">
                                    <span className="text-teal-400">•</span>
                                    <span className="line-clamp-1">{line}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm">
                              <h6 className="text-[9px] font-bold text-teal-600 uppercase tracking-widest mb-2">Assessment</h6>
                              <ul className="space-y-1">
                                {(visit.soapNote.Assessment || "Evaluation in progress").split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2).slice(0, 3).map((line, idx) => (
                                  <li key={idx} className="text-[11px] text-slate-700 flex gap-1.5">
                                    <span className="text-teal-400">•</span>
                                    <span className="line-clamp-1">{line}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm">
                              <h6 className="text-[9px] font-bold text-teal-600 uppercase tracking-widest mb-2">Plan</h6>
                              <ul className="space-y-1">
                                {(visit.soapNote.Plan || "Advised follow-up").split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 2).slice(0, 3).map((line, idx) => (
                                  <li key={idx} className="text-[11px] text-slate-700 flex gap-1.5">
                                    <span className="text-teal-400">•</span>
                                    <span className="line-clamp-1">{line}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                        {visit.suggestedInvestigations?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {visit.suggestedInvestigations.map((inv, idx) => (
                              <span key={idx} className={`text-[10px] px-2 py-0.5 rounded border ${inv.priority === 'High' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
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
          <Card className="animate-in slide-in-from-right-4 duration-300">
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
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => {
                              if (window.confirm("Are you sure you want to delete this prescription?")) {
                                useStore.getState().deletePrescription(prescription.id, patient.id);
                              }
                            }}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-slate-900 mb-2">Medications:</h5>
                        <div className="space-y-3">
                          {prescription.medications.map((med, idx) => (
                            <div key={idx} className="flex flex-col text-sm pl-3 border-l-2 border-slate-300">
                              <span className="font-bold text-slate-900">{idx + 1}. {med.name}</span>
                              <span className="text-slate-700 mt-1">{med.dosage} | Freq: {med.frequency} | Dur: {med.duration}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <h5 className="text-sm font-semibold text-slate-900">Instructions:</h5>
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
              <Card className="border-indigo-200/60 bg-indigo-50/20">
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
                        <p className="text-sm font-medium text-slate-900">Analyzing medical report...</p>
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
                    <div className="mt-4 p-3 bg-red-50 text-red-800 text-sm rounded-md flex items-start gap-2 border border-red-100">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p>{uploadError}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

               {patientAnalyzedReports.length === 0 ? (
                <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <Activity className="mx-auto h-8 w-8 text-slate-300 mb-3" />
                  <p className="font-medium text-slate-900">No analyzed reports yet</p>
                  <p className="text-sm mt-1 max-w-sm mx-auto">Upload a patient's lab report above to automatically extract data and generate AI clinical insights.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {patientAnalyzedReports.map((report) => (
                     <Card key={report.id} className="overflow-hidden">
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
                            <div className="flex items-center gap-2">
                              <Button variant="outline" size="sm" onClick={() => handleExportLabReportPDF(report)}>
                                <Printer className="h-4 w-4 mr-2" />
                                Export PDF
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                onClick={() => {
                                  if (window.confirm("Are you sure you want to delete this lab report analysis?")) {
                                    useStore.getState().deleteAnalyzedReport(report.id, patient.id);
                                  }
                                }}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-5 space-y-6">
                           <div>
                             <h4 className="text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Clinical Summary</h4>
                             <p className="text-slate-800 font-medium text-sm leading-relaxed border-l-4 border-teal-500 pl-4 py-1">
                               {report.summary}
                             </p>
                           </div>

                           {report.extractedData.abnormalValues && report.extractedData.abnormalValues.length > 0 && (
                             <div>
                               <h4 className="text-[11px] font-bold text-red-600 mb-3 uppercase tracking-widest flex items-center gap-1.5">
                                 <AlertTriangle className="h-4 w-4" />
                                 Abnormal Findings
                               </h4>
                               <div className="flex flex-wrap gap-2">
                                 {report.extractedData.abnormalValues.map((val, idx) => (
                                   <div key={idx} className="bg-red-50 text-red-700 text-[11px] font-bold px-3 py-1.5 rounded-full border border-red-100 flex items-center gap-1.5 shadow-sm">
                                      <div className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                                      {val}
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}

                           <div className="grid md:grid-cols-2 gap-5">
                              <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg">
                                <h4 className="text-[11px] font-bold text-slate-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                                  <Activity size={14} className="text-teal-600" />
                                  Clinical Insights
                                </h4>
                                <ul className="space-y-2">
                                  {report.insights.split(/[•\n]/).map((l: string) => l.trim()).filter((l: string) => l.length > 2).map((insight, idx) => (
                                    <li key={idx} className="text-sm text-slate-700 flex gap-2">
                                      <span className="text-teal-500 font-bold">•</span>
                                      <span>{insight.replace(/^•\s*/, '')}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                              <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg">
                                <h4 className="text-[11px] font-bold text-slate-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                                  <Stethoscope size={14} className="text-indigo-600" />
                                  Recommendations
                                </h4>
                                <ul className="space-y-2">
                                  {report.recommendations.split(/[•\n]/).map((l: string) => l.trim()).filter((l: string) => l.length > 2).map((rec, idx) => (
                                    <li key={idx} className="text-sm text-slate-700 flex gap-2">
                                      <span className="text-indigo-500 font-bold">•</span>
                                      <span>{rec.replace(/^•\s*/, '')}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                           </div>

                           <div>
                             <h4 className="text-[11px] font-bold text-slate-500 mb-4 uppercase tracking-widest">Laboratory Results Table</h4>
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
                                    {(() => {
                                      const extractedTests = report.extractedData.extractedTests || [];
                                      const testNames = report.extractedData.testNames || [];
                                      
                                      if (extractedTests.length > 0) {
                                        return extractedTests.map((test: any, idx: number) => (
                                          <tr key={idx} className={test.isAbnormal ? "bg-red-50/30" : "hover:bg-slate-50/50 transition-colors"}>
                                            <td className="px-4 py-3 font-medium text-slate-900 border-b border-slate-50">
                                              <div className="flex items-center gap-2">
                                                {test.isAbnormal && <AlertTriangle className="h-3 w-3 text-red-500 flex-shrink-0" />}
                                                <span className="truncate max-w-[200px] md:max-w-none" title={test.testName}>{test.testName}</span>
                                              </div>
                                            </td>
                                            <td className={`px-4 py-3 border-b border-slate-50 ${test.isAbnormal ? "text-red-700 font-bold" : "text-slate-900"}`}>{test.result || "-"}</td>
                                            <td className="px-4 py-3 border-b border-slate-50 text-slate-600 italic text-sm">{test.referenceRange || "-"}</td>
                                          </tr>
                                        ));
                                      }
                                      
                                      return testNames.map((testName: string, idx: number) => {
                                        const resultsObj = report.extractedData.results || {};
                                        const rangesObj = report.extractedData.referenceRanges || {};
                                        let result = resultsObj[testName];
                                        let range = rangesObj[testName];
                                        
                                        if (!result) {
                                          const key = Object.keys(resultsObj).find(k => k.toLowerCase().trim() === testName.toLowerCase().trim());
                                          if (key) result = resultsObj[key];
                                        }
                                        if (!range) {
                                          const key = Object.keys(rangesObj).find(k => k.toLowerCase().trim() === testName.toLowerCase().trim());
                                          if (key) range = rangesObj[key];
                                        }

                                        const isOftenAbnormal = report.extractedData.abnormalValues?.some((abn: string) => 
                                          abn.toLowerCase().includes(testName.toLowerCase())
                                        );
                                        
                                        return (
                                          <tr key={idx} className={isOftenAbnormal ? "bg-red-50/30" : "hover:bg-slate-50/50 transition-colors"}>
                                            <td className="px-4 py-3 font-medium text-slate-900 border-b border-slate-50">
                                              <div className="flex items-center gap-2">
                                                {isOftenAbnormal && <AlertTriangle className="h-3 w-3 text-red-500 flex-shrink-0" />}
                                                <span className="truncate max-w-[200px] md:max-w-none" title={testName}>{testName}</span>
                                              </div>
                                            </td>
                                            <td className={`px-4 py-3 border-b border-slate-50 ${isOftenAbnormal ? "text-red-700 font-bold" : "text-slate-900"}`}>{result || "-"}</td>
                                            <td className="px-4 py-3 border-b border-slate-50 text-slate-600 italic text-sm">{range || "-"}</td>
                                          </tr>
                                        );
                                      });
                                    })()}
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
              <Card>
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
                <Card className="p-4">
                  <h3 className="text-md font-bold text-slate-900 mb-4 flex items-center gap-2">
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
              <Card className="overflow-hidden">
                <CardHeader className="bg-slate-50/50 pb-4 border-b border-slate-100">
                  <CardTitle className="text-lg text-slate-900">Vitals History</CardTitle>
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
                            <td className="px-4 py-3 text-slate-900">{new Date(v.date).toLocaleString(undefined, {dateStyle: 'short', timeStyle: 'short'})}</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('bp', 0, v.bp) ? 'text-red-700 bg-red-50' : 'text-slate-900'}`}>{v.bp}</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('hr', v.hr) ? 'text-red-700 bg-red-50' : 'text-slate-900'}`}>{v.hr}</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('temp', v.temp) ? 'text-red-700 bg-red-50' : 'text-slate-900'}`}>{v.temp} °C</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('spo2', v.spo2) ? 'text-red-700 bg-red-50' : 'text-slate-900'}`}>{v.spo2} %</td>
                            <td className={`px-4 py-3 font-medium ${checkAbnormal('bloodSugar', v.bloodSugar) ? 'text-red-700 bg-red-50' : 'text-slate-900'}`}>{v.bloodSugar}</td>
                            <td className="px-4 py-3 text-slate-900">{v.weight} kg</td>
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
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                MediSense Pro
              </h1>
              <p className="text-slate-600 mt-1">Clinical Decision Support System</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-semibold text-slate-900">Dr. {doctor?.name}</h2>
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
            <div className="text-sm text-slate-500 max-w-xs">
              <p>AI-generated clinical summaries are intended for decision support and require physician verification.</p>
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
