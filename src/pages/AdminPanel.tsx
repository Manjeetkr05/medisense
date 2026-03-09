import React, { useEffect, useState } from "react";
import { collection, query, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { Doctor } from "../types";
import { useStore } from "../store/useStore";
import { Shield, CheckCircle, XCircle, Trash2, Loader2, UserCog } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Navigate } from "react-router-dom";

export default function AdminPanel() {
  const doctor = useStore((state) => state.doctor);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (doctor?.role !== 'admin') return;

    const q = query(collection(db, "doctors"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docsData: Doctor[] = [];
      snapshot.forEach((doc) => {
        // Map uid to id for the UI if needed, though we store it as uid in firestore
        const data = doc.data();
        docsData.push({
          id: data.uid || doc.id,
          name: data.name,
          email: data.email,
          specialty: data.specialty,
          role: data.role,
          status: data.status,
        } as Doctor);
      });
      setDoctors(docsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "doctors");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [doctor]);

  const handleUpdateStatus = async (doctorId: string, newStatus: 'pending' | 'approved') => {
    try {
      await updateDoc(doc(db, "doctors", doctorId), { status: newStatus });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `doctors/${doctorId}`);
    }
  };

  const handleUpdateRole = async (doctorId: string, newRole: 'admin' | 'doctor') => {
    try {
      await updateDoc(doc(db, "doctors", doctorId), { role: newRole });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `doctors/${doctorId}`);
    }
  };

  const handleDeleteDoctor = async (doctorId: string) => {
    if (!window.confirm("Are you sure you want to delete this doctor? This action cannot be undone.")) return;
    try {
      await deleteDoc(doc(db, "doctors", doctorId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `doctors/${doctorId}`);
    }
  };

  if (doctor?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-teal-100 rounded-lg text-teal-700">
          <Shield size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Panel</h1>
          <p className="text-slate-500">Manage doctor accounts and permissions</p>
        </div>
      </div>

      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <UserCog className="w-5 h-5 text-teal-600" />
            Doctor Accounts
          </CardTitle>
          <CardDescription>
            Review and approve doctor registrations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            </div>
          ) : doctors.length === 0 ? (
            <div className="text-center p-8 text-slate-500">
              No doctors found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-sm font-medium text-slate-500">
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Specialty</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctors.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-medium text-slate-900">{d.name}</td>
                      <td className="p-4 text-slate-600">{d.email}</td>
                      <td className="p-4 text-slate-600">{d.specialty || 'N/A'}</td>
                      <td className="p-4">
                        <select
                          value={d.role}
                          onChange={(e) => handleUpdateRole(d.id, e.target.value as 'admin' | 'doctor')}
                          disabled={d.id === doctor.id}
                          className="text-sm border-slate-200 rounded-md shadow-sm focus:ring-teal-500 focus:border-teal-500 disabled:opacity-50"
                        >
                          <option value="doctor">Doctor</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          d.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {d.status === 'approved' ? 'Approved' : 'Pending'}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {d.status === 'pending' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600 border-green-200 hover:bg-green-50"
                            onClick={() => handleUpdateStatus(d.id, 'approved')}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" /> Approve
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-amber-600 border-amber-200 hover:bg-amber-50"
                            onClick={() => handleUpdateStatus(d.id, 'pending')}
                            disabled={d.id === doctor.id}
                          >
                            <XCircle className="w-4 h-4 mr-1" /> Revoke
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleDeleteDoctor(d.id)}
                          disabled={d.id === doctor.id}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
