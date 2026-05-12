import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Stethoscope,
  ShieldCheck,
  Activity,
  ArrowRight,
  Fingerprint,
  Radio,
  Microscope,
  Dna,
  Sparkles,
  Workflow,
  Plus,
  Globe,
  HeartPulse,
  UserCheck,
  Users,
  FileText,
  Pill
} from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";

export default function Landing() {
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const yHero = useTransform(scrollY, [0, 500], [0, 150]);
  const opacityHero = useTransform(scrollY, [0, 300], [1, 0]);

  const workflowSteps = [
    {
      icon: Users,
      title: "Patient Intake",
      desc: "Full patient roster management—add, update, and track history with clinical demographic filtering.",
      glow: "bg-emerald-400/20",
      accent: "text-emerald-600",
      iconBg: "bg-emerald-50",
      border: "border-emerald-100"
    },
    {
      icon: Activity,
      title: "AI Differential",
      desc: "Symptom analysis using Gemini AI with urgency classification and specialist referral suggestions.",
      glow: "bg-teal-400/20",
      accent: "text-teal-600",
      iconBg: "bg-teal-50",
      border: "border-teal-100"
    },
    {
      icon: Microscope,
      title: "AI Lab Analyzer",
      desc: "Upload CBC, LFT, RFT, thyroid, and pathology reports for AI-assisted interpretation and abnormal value detection.",
      isNew: true,
      glow: "bg-emerald-400/20",
      accent: "text-emerald-600",
      iconBg: "bg-emerald-50",
      border: "border-emerald-100"
    },
    {
      icon: FileText,
      title: "SOAP Notes",
      desc: "SOAP-format AI-generated medical reports tailored for Indian healthcare context and precision.",
      glow: "bg-teal-400/20",
      accent: "text-teal-600",
      iconBg: "bg-teal-50",
      border: "border-teal-100"
    },
    {
      icon: Pill,
      title: "Prescriptions",
      desc: "Evidence-based prescription suggestions using generic drug names from the Indian formulary.",
      glow: "bg-emerald-400/20",
      accent: "text-emerald-600",
      iconBg: "bg-emerald-50",
      border: "border-emerald-100"
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9F8] flex flex-col font-sans text-slate-800 relative overflow-hidden">
      {/* Futuristic Medical Green Background */}
      <div className="fixed inset-0 z-0">
        <motion.div 
          animate={{ 
            x: [0, 50, 0], 
            y: [0, 30, 0],
            scale: [1, 1.1, 1]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[10%] -left-[5%] w-[800px] h-[800px] bg-emerald-100/40 rounded-full blur-[120px]"
        />
        <motion.div 
          animate={{ 
            x: [0, -40, 0], 
            y: [0, 60, 0],
            scale: [1, 1.2, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[20%] -right-[10%] w-[700px] h-[700px] bg-teal-50/60 rounded-full blur-[150px]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.8)_0%,transparent_100%)]"></div>
        
        {/* Soft Neural Grid in Mint */}
        <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#10b981_1px,transparent_1px),linear-gradient(to_bottom,#10b981_1px,transparent_1px)] bg-[size:60px_60px]"></div>
      </div>

      <header className="sticky top-0 px-8 md:px-16 py-5 flex items-center justify-between border-b border-white/80 bg-white/40 backdrop-blur-2xl z-50">
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="flex items-center gap-4 group cursor-pointer"
          onClick={() => navigate("/")}
        >
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-400 blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
            <div className="relative bg-emerald-600 p-2.5 rounded-2xl shadow-xl shadow-emerald-200 group-hover:scale-105 transition-transform duration-500">
              <Stethoscope size={24} className="text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
              <Plus size={10} className="text-emerald-600 font-black" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-black tracking-tight text-slate-900 leading-none">MEDISENSE</span>
            <span className="text-[10px] font-black tracking-[0.3em] text-emerald-600 uppercase mt-1">Pro Clinical</span>
          </div>
        </motion.div>

        <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate("/login")}
              className="px-8 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-black tracking-widest uppercase hover:bg-emerald-700 hover:scale-105 active:scale-95 transition-all duration-300 shadow-lg shadow-emerald-200"
            >
              Initialize
            </button>
        </div>
      </header>

      <main className="flex-1 z-10 relative">
        {/* Elegant Hero Section */}
        <section className="min-h-[85vh] flex flex-col items-center justify-center px-6 text-center pt-20">
          <motion.div
            style={{ y: yHero, opacity: opacityHero }}
            className="max-w-5xl mx-auto"
          >
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-black tracking-widest uppercase mb-10 shadow-sm"
            >
              <Plus size={14} className="bg-emerald-600 text-white rounded-full p-0.5" />
              <span>Future-Ready Clinical Intelligence</span>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-6xl md:text-[8rem] font-black tracking-tighter text-slate-900 leading-[0.85] mb-12"
            >
              Built for <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400">Indian Doctors.</span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="text-slate-500 max-w-3xl mx-auto text-lg md:text-2xl font-semibold leading-relaxed mb-16"
            >
              AI-Powered Clinical Decision Support for Indian Healthcare Professionals. 
              Empowering doctors with evidence-based intelligence and seamless patient management.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="flex flex-col md:flex-row items-center justify-center gap-8"
            >
              <button 
                onClick={() => navigate("/login")}
                className="group relative px-12 py-6 rounded-[2rem] bg-emerald-600 text-white font-black tracking-widest uppercase overflow-hidden shadow-2xl shadow-emerald-200 transition-all duration-500 hover:scale-105 active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <span className="relative z-10 flex items-center gap-3 text-lg">
                  Access Portal <ArrowRight size={20} className="group-hover:translate-x-2 transition-transform" />
                </span>
              </button>
            </motion.div>
          </motion.div>
          
          {/* Floating Glass Panels Decoration */}
          <div className="absolute top-[40%] -left-[10%] w-64 h-64 bg-white/20 border border-white/40 backdrop-blur-2xl rounded-[3rem] rotate-12 -z-10 shadow-2xl hidden lg:block"></div>
          <div className="absolute top-[60%] -right-[5%] w-80 h-80 bg-emerald-50/30 border border-white/60 backdrop-blur-2xl rounded-[4rem] -rotate-12 -z-10 shadow-2xl hidden lg:block"></div>
        </section>

        {/* Futuristic Workflow Section */}
        <section className="py-40 px-8 md:px-16 max-w-[1500px] mx-auto relative">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-32 space-y-4"
          >
            <h3 className="text-4xl md:text-6xl font-black tracking-tight text-slate-900">Clinical Workflow</h3>
            <p className="text-slate-400 text-xl font-bold max-w-2xl mx-auto">A comprehensive ecosystem designed to streamline patient care and clinical documentation.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8">
            {workflowSteps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
                whileHover={{ y: -12 }}
                className="group relative bg-white/40 backdrop-blur-3xl p-10 rounded-[3rem] border border-white/80 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.05)] transition-all duration-500 flex flex-col h-[480px]"
              >
                {/* Ambient Glow */}
                <div className={`absolute -top-10 -right-10 w-40 h-40 ${step.glow} blur-[60px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700`}></div>
                
                {step.isNew && (
                  <div className="absolute top-8 right-8 px-3 py-1 bg-emerald-50 border border-emerald-100 rounded-full">
                    <span className="text-[10px] font-black tracking-widest text-emerald-600 uppercase">Nex-Gen</span>
                  </div>
                )}
                
                <div className="relative z-10 space-y-8">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${step.iconBg} ${step.accent} group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-inner`}>
                    <step.icon size={32} strokeWidth={2.5} />
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="text-2xl font-black text-slate-900 tracking-tight">{step.title}</h4>
                    <p className="text-slate-500 font-bold leading-relaxed">{step.desc}</p>
                  </div>
                </div>

                <div className="mt-auto pt-10 flex items-center gap-2 text-emerald-600 font-black text-xs tracking-widest uppercase opacity-0 group-hover:opacity-100 transition-all">
                  Initialize <ArrowRight size={14} />
                </div>

                {/* Accent Line */}
                <div className={`absolute bottom-0 left-0 w-full h-1.5 ${step.accent.replace('text-', 'bg-')} scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left`}></div>
                
                {/* Frosted Glass Reflection */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-50 pointer-events-none rounded-[3rem]"></div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* SDG 3 Alignment Section */}
        <section className="py-40 px-8 md:px-16 max-w-[1500px] mx-auto relative">
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-[3rem] bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-600 p-12 md:p-24 text-white shadow-[0_40px_100px_-20px_rgba(16,185,129,0.4)]"
          >
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
            
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
              <div className="space-y-10">
                <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[10px] font-black tracking-[0.3em] uppercase">
                  <Globe size={16} /> United Nations Goal 3
                </div>
                <h3 className="text-4xl md:text-7xl font-black tracking-tight leading-[1.1]">
                  Good Health and <br /> Well-being
                </h3>
                <p className="text-xl md:text-2xl font-medium text-emerald-50 leading-relaxed max-w-xl opacity-90">
                  MediSense Pro aligns directly with the UN's Sustainable Development Goal (SDG) 3 by promoting better healthcare accessibility and delivery through AI-driven clinical efficiency.
                </p>
                <div className="flex flex-wrap gap-6 pt-6">
                  <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20">
                    <HeartPulse size={24} className="text-emerald-200" />
                    <span className="font-bold tracking-tight">Equitable Health</span>
                  </div>
                  <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20">
                    <UserCheck size={24} className="text-emerald-200" />
                    <span className="font-bold tracking-tight">Patient Centric</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2.5rem] p-10 md:p-14 space-y-10">
                <p className="text-lg font-black uppercase tracking-widest text-emerald-100">Our Clinical Commitment</p>
                <ul className="space-y-8">
                  <li className="flex items-start gap-6">
                    <div className="w-8 h-8 rounded-full bg-emerald-400/30 flex-shrink-0 mt-1 flex items-center justify-center text-xs font-black border border-white/20">1</div>
                    <p className="text-lg md:text-xl font-medium leading-snug">Empowering doctors to spend more time on patient care by reducing clinical documentation overhead.</p>
                  </li>
                  <li className="flex items-start gap-6">
                    <div className="w-8 h-8 rounded-full bg-emerald-400/30 flex-shrink-0 mt-1 flex items-center justify-center text-xs font-black border border-white/20">2</div>
                    <p className="text-lg md:text-xl font-medium leading-snug">Bridging clinical disparities with AI-augmented diagnostic tools for resource-constrained environments.</p>
                  </li>
                  <li className="flex items-start gap-6">
                    <div className="w-8 h-8 rounded-full bg-emerald-400/30 flex-shrink-0 mt-1 flex items-center justify-center text-xs font-black border border-white/20">3</div>
                    <p className="text-lg md:text-xl font-medium leading-snug">Ensuring evidence-based guidance for healthcare professionals at all experience levels across India.</p>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="py-32 px-8 md:px-16 bg-white border-t border-slate-100 z-10">
        <div className="max-w-[1500px] mx-auto grid grid-cols-1 lg:grid-cols-4 gap-20 items-start">
          <div className="col-span-1 lg:col-span-2 space-y-10">
            <div className="flex items-center gap-4">
              <div className="bg-emerald-600 p-2.5 rounded-2xl shadow-lg shadow-emerald-200">
                <Stethoscope size={28} className="text-white" />
              </div>
              <span className="text-3xl font-black tracking-tight text-slate-900">MEDISENSE PRO</span>
            </div>
            <p className="text-slate-400 text-xl font-bold leading-relaxed max-w-sm">
              AI-Powered Clinical Decision Support designed specifically for Indian healthcare professionals.
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-10 col-span-1 lg:col-span-2">
            <div className="space-y-8">
              <h5 className="text-xs font-black uppercase tracking-[0.4em] text-slate-900">Capabilities</h5>
              <ul className="space-y-4 text-lg font-bold text-slate-400">
                <li className="hover:text-emerald-600 cursor-pointer transition-colors">AI Diagnostics</li>
                <li className="hover:text-emerald-600 cursor-pointer transition-colors">Lab Analyzer</li>
                <li className="hover:text-emerald-600 cursor-pointer transition-colors">Clinical Reports</li>
              </ul>
            </div>
            <div className="space-y-8">
              <h5 className="text-xs font-black uppercase tracking-[0.4em] text-slate-900">Resources</h5>
              <ul className="space-y-4 text-lg font-bold text-slate-400">
                <li className="hover:text-emerald-600 cursor-pointer transition-colors">Security</li>
                <li className="hover:text-emerald-600 cursor-pointer transition-colors">Compliance</li>
                <li className="hover:text-emerald-600 cursor-pointer transition-colors">Doctor Portal</li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="max-w-[1500px] mx-auto pt-20 mt-20 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-10">
          <p className="text-xs font-black text-slate-300 uppercase tracking-[0.5em]">
            &copy; {new Date().getFullYear()} MEDISENSE PRO
          </p>
          <div className="flex items-center gap-10 grayscale opacity-40">
            <ShieldCheck size={20} />
            <Workflow size={20} />
            <Fingerprint size={20} />
          </div>
        </div>
      </footer>
    </div>
  );
}
