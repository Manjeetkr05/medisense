import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { HeartPulse, Globe, Shield, UserCheck } from 'lucide-react';

export default function About() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="text-center space-y-4 pt-10 pb-6">
        <div className="bg-teal-50 w-20 h-20 mx-auto rounded-full flex items-center justify-center text-teal-800 border-2 border-teal-100 shadow-sm">
          <HeartPulse size={40} strokeWidth={2.5} />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">MediSense Pro</h1>
        <p className="text-xl text-slate-500 max-w-2xl mx-auto">
          Empowering Healthcare with Intelligent Clinical Documentation & Seamless Patient Engagement.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-slate-200 hover:border-teal-200 transition-colors">
          <CardHeader>
             <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                 <Shield size={24} />
               </div>
               <CardTitle className="text-xl">For Doctors</CardTitle>
             </div>
          </CardHeader>
          <CardContent className="text-slate-600 space-y-2">
            <p>
              MediSense Pro reduces clinical documentation overhead by generating intelligent insights, differential checklists, and SOAP notes from uploaded medical narratives. 
            </p>
            <p>
              It serves as a smart assistant—organizing thoughts and streamlining workflows without overriding professional clinical judgment.
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 hover:border-teal-200 transition-colors">
          <CardHeader>
             <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                 <UserCheck size={24} />
               </div>
               <CardTitle className="text-xl">For Patients</CardTitle>
             </div>
          </CardHeader>
          <CardContent className="text-slate-600 space-y-2">
            <p>
              The Patient Portal bridges the gap between appointments, allowing patients to access their records, track vital signs, review prescriptions, and find nearby specialists.
            </p>
            <p>
              We believe informed patients are empowered to take charge of their own health journeys.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-teal-200 bg-gradient-to-br from-teal-50 to-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-100 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2" />
        <CardHeader className="relative z-10 pb-2">
          <div className="flex items-center gap-3">
             <div className="p-3 bg-teal-600 text-white rounded-xl shadow-sm">
               <Globe size={32} />
             </div>
             <div>
               <p className="text-sm font-bold text-teal-600 tracking-wider uppercase">United Nations Goal 3</p>
               <CardTitle className="text-2xl text-slate-800">Good Health and Well-being</CardTitle>
             </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 text-slate-700 leading-relaxed space-y-4 pt-4">
          <p className="text-lg font-medium text-slate-800">
            Ensure healthy lives and promote well-being for all at all ages.
          </p>
          <p>
            MediSense Pro aligns directly with the UN's Sustainable Development Goal (SDG) 3 by promoting better healthcare accessibility and delivery. By enabling doctors to spend less time on paperwork and more time on patient care, we contribute to increased health system efficiency. 
          </p>
          <p>
            Furthermore, by granting patients unparalleled access to their own medical data and connecting them securely with specialists, we foster a truly patient-centric healthcare environment capable of bridging disparities.
          </p>
          <div className="pt-4 border-t border-teal-100 italic text-sm text-slate-500">
            Developed with a commitment to sustainable, equitable global health innovation.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
