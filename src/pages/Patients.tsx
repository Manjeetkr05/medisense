import React, { useState } from "react";
import { useStore } from "../store/useStore";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Users, UserPlus, Search, ChevronRight, User, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Patients() {
  const { patients, addPatient, deletePatient, setActivePatient, activePatientId } =
    useStore();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: "",
    age: "",
    gender: "Male",
    mrn: "",
    contact: "",
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError("");
    
    if (!newPatient.name || !newPatient.age || !newPatient.contact) {
      setSaveError("Please fill in Name, Age, and Contact Number.");
      return;
    }

    // Check for duplicates before saving
    const isDuplicateMrn = newPatient.mrn && patients.some(p => p.mrn === newPatient.mrn);
    const isDuplicateNameContact = patients.some(p => 
      p.name.toLowerCase() === newPatient.name.toLowerCase() && 
      p.contact === newPatient.contact
    );

    if (isDuplicateMrn) {
      setSaveError(`A patient with MRN "${newPatient.mrn}" already exists.`);
      return;
    }

    if (isDuplicateNameContact) {
      setSaveError("A patient with this name and contact number is already registered.");
      return;
    }

    const patient = {
      id: newPatient.mrn ? `patient-${newPatient.mrn}` : `patient-${Date.now()}`,
      name: newPatient.name,
      age: parseInt(newPatient.age),
      gender: newPatient.gender,
      mrn: newPatient.mrn || `MRN-${Math.floor(Math.random() * 10000)}`,
      contact: newPatient.contact,
      doctorId: "default"
    };

    try {
      setSaving(true);
      await addPatient(patient);
      setShowAdd(false);
      setNewPatient({ name: "", age: "", gender: "Male", mrn: "", contact: "" });
    } catch (error: any) {
      console.error("Save patient error:", error);
      setSaveError("Failed to save patient. Check console for details.");
    } finally {
      setSaving(false);
    }
  };

  const handleSelectPatient = (id: string) => {
    setActivePatient(id);
    navigate(`/patients/${id}`);
  };

  const handleDeletePatient = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete patient "${name}"? This will remove all their records.`)) {
      try {
        await deletePatient(id);
      } catch (err) {
        alert("Failed to delete patient.");
      }
    }
  };

  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.mrn.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-3 rounded-xl text-blue-700">
            <Users size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Patient Roster
            </h1>
            <p className="text-slate-500 mt-1">
              Manage and select patients for clinical analysis.
            </p>
          </div>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)} className="shadow-sm">
          <UserPlus className="mr-2 h-4 w-4" /> Add Patient
        </Button>
      </div>

      {showAdd && (
        <Card className="border-teal-200 shadow-md bg-teal-50/30">
          <CardHeader>
            <CardTitle className="text-lg">Register New Patient</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleAdd}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <Input
                  required
                  value={newPatient.name}
                  onChange={(e) =>
                    setNewPatient({ ...newPatient, name: e.target.value })
                  }
                  placeholder="e.g. John Smith"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Age
                </label>
                <Input
                  required
                  type="number"
                  value={newPatient.age}
                  onChange={(e) =>
                    setNewPatient({ ...newPatient, age: e.target.value })
                  }
                  placeholder="e.g. 45"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Gender
                </label>
                <select
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                  value={newPatient.gender}
                  onChange={(e) =>
                    setNewPatient({ ...newPatient, gender: e.target.value })
                  }
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  MRN (Optional)
                </label>
                <Input
                  value={newPatient.mrn}
                  onChange={(e) =>
                    setNewPatient({ ...newPatient, mrn: e.target.value })
                  }
                  placeholder="Auto-generated if blank"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Contact Number</label>
                <Input required value={newPatient.contact} onChange={(e) => setNewPatient({ ...newPatient, contact: e.target.value })} placeholder="e.g. +91 9876543210" />
              </div>
              {saveError && (
                <div className="lg:col-span-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-md text-sm">
                  {saveError}
                </div>
              )}
              <div className="lg:col-span-4 flex justify-end gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAdd(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Patient"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-sm border-slate-200/60">
        <CardHeader className="pb-4">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400"
              size={18}
            />
            <Input
              className="pl-10 h-11"
              placeholder="Search patients by name or MRN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-slate-200 overflow-x-auto w-full">
            <table className="w-full min-w-[600px] text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">MRN</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Age/Gender</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No patients found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((patient) => (
                    <tr
                      key={patient.id}
                      className={`hover:bg-slate-50 transition-colors ${activePatientId === patient.id ? "bg-teal-50/50" : ""}`}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {patient.mrn}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {patient.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {patient.age} • {patient.gender}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {patient.contact || "N/A"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectPatient(patient.id)}
                            className="text-teal-700 border-teal-200 hover:bg-teal-50"
                          >
                            <User size={16} className="mr-1" /> Profile
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePatient(patient.id, patient.name)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
