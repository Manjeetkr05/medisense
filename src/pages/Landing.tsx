import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Stethoscope,
  ShieldCheck,
  Activity,
  ArrowRight,
  Users,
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
            AI-Powered <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-700 to-blue-700">
              Clinical Decision Support
            </span>
          </h2>

          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Empowering healthcare professionals with AI-driven differential
            diagnosis, patient tracking, and evidence-based clinical insights.
          </p>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              className="h-14 px-8 text-lg rounded-full shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
              onClick={() => navigate("/login")}
            >
              Access Doctor Portal <ArrowRight className="ml-2" size={20} />
            </Button>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl z-10 w-full">
          {[
            {
              icon: Activity,
              title: "Differential Diagnosis",
              desc: "Advanced AI analysis of patient symptoms to suggest possible conditions and clinical next steps.",
            },
            {
              icon: Users,
              title: "Patient Tracking",
              desc: "Securely manage your patient roster, track assessment history, and monitor health trends.",
            },
            {
              icon: ShieldCheck,
              title: "Evidence-Based",
              desc: "Built for medical professionals to augment clinical judgment with structured AI insights.",
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center hover:shadow-md transition-shadow"
            >
              <div className="h-14 w-14 bg-teal-50 text-teal-700 rounded-2xl flex items-center justify-center mb-6">
                <feature.icon size={28} />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-slate-900">
                {feature.title}
              </h3>
              <p className="text-slate-500 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="py-8 text-center text-slate-500 text-sm bg-white border-t border-slate-100 z-10">
        <p>
          &copy; {new Date().getFullYear()} MediSense Pro. For healthcare
          professionals only.
        </p>
      </footer>
    </div>
  );
}
