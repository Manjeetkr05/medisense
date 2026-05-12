import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Stethoscope,
  ShieldCheck,
  Activity,
  ArrowRight,
  Users,
  HeartPulse,
  FileText,
  Pill,
} from "lucide-react";
import { Button } from "../components/ui/button";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <header className="px-4 md:px-8 py-6 flex items-center justify-between bg-white shadow-sm z-10">
        <div className="flex items-center gap-3 text-teal-800">
          <Stethoscope size={32} strokeWidth={2.5} />
          <h1 className="text-2xl font-bold tracking-tight">MediSense Pro</h1>
        </div>
        <div className="flex gap-4">
          <Button
            variant="outline"
            className="hidden sm:inline-flex"
            onClick={() => navigate("/login")}
          >
            Doctor Portal
          </Button>
          <Button onClick={() => navigate("/login")}>Login</Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 relative overflow-hidden py-12">
        {/* Background Decorative Elements */}
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

        <div className="max-w-4xl z-10 space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-50 text-teal-800 border border-teal-100 text-sm font-medium mb-4 shadow-sm">
            <ShieldCheck size={16} />
            <span>SDG 3: Good Health and Well-Being | Clinical Edition</span>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Built for Indian Doctors. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-700 to-blue-700">
              Powered by AI.
            </span>
          </h2>

          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            AI-assisted clinical documentation, differential checklists, and patient management — designed for India's healthcare reality.
          </p>



          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4 w-full px-4">
            <Button
              size="lg"
              className="h-14 px-8 text-lg rounded-full shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
              onClick={() => navigate("/login")}
            >
              Access Portal <ArrowRight className="ml-2" size={20} />
            </Button>
          </div>
        </div>

        <div className="mt-24 max-w-5xl z-10 w-full px-4">
          <div className="text-center mb-12">
            <h3 className="text-2xl font-bold text-slate-900">The Clinical Workflow</h3>
            <p className="text-slate-500 mt-2">Streamlined from intake to prescription.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                icon: Users,
                title: "1. Patient Intake",
                desc: "Securely register and manage patient history.",
              },
              {
                icon: Activity,
                title: "2. AI Differential",
                desc: "Generate checklists based on symptoms.",
              },
              {
                icon: FileText,
                title: "3. SOAP Notes",
                desc: "Auto-structured clinical documentation.",
              },
              {
                icon: Pill,
                title: "4. Prescriptions",
                desc: "Draft and export treatment plans easily.",
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col items-center text-center hover:shadow-md transition-shadow duration-200"
              >
                <div className="h-14 w-14 bg-teal-50 text-teal-700 rounded-2xl flex items-center justify-center mb-6">
                  <feature.icon size={28} />
                </div>
                <h4 className="text-lg font-bold mb-3 text-slate-900">
                  {feature.title}
                </h4>
                <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-slate-500 text-sm bg-white border-t border-slate-100 z-10 flex flex-col items-center justify-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-medium text-slate-600 px-4">
          <span>Built for SDG 3: Good Health and Well-Being</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span>🇮🇳 Optimized for Indian Healthcare</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span>AI-assisted</span>
        </div>
        <p>
          &copy; {new Date().getFullYear()} MediSense Pro. For healthcare professionals only.
        </p>
      </footer>
    </div>
  );
}
