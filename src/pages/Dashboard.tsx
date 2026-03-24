import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  HeartPulse,
  History,
  ArrowRight,
  Lightbulb,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useStore } from "../store/useStore";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { generateHealthTip } from "../lib/gemini";

export default function Dashboard() {
  const { doctor, patients, symptomHistory, healthTips, addHealthTip } =
    useStore();
  const navigate = useNavigate();
  const [symptomInput, setSymptomInput] = useState("");
  const [loadingTip, setLoadingTip] = useState(false);

  const recentCheck = symptomHistory[0];
  const latestTip = healthTips[0];

  const [lastTipAttempt, setLastTipAttempt] = useState<number>(0);

  useEffect(() => {
    const fetchTip = async () => {
      const now = Date.now();
      // Only attempt if we haven't tried in the last 15 minutes and the tip is missing/old
      if (
        (healthTips.length === 0 ||
        new Date(healthTips[0].date).toDateString() !==
          new Date().toDateString()) &&
        now - lastTipAttempt > 15 * 60 * 1000 // 15 mins
      ) {
        setLoadingTip(true);
        setLastTipAttempt(now);
        try {
          const tip = await generateHealthTip();
          addHealthTip({
            id: Date.now().toString(),
            date: new Date().toISOString(),
            title: "Daily Insight",
            content: tip,
            category: "general"
          });
        } catch (error) {
          console.error("Failed to fetch tip", error);
        } finally {
          setLoadingTip(false);
        }
      }
    };
    fetchTip();
  }, [healthTips, addHealthTip, lastTipAttempt]);

  const handleQuickAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (symptomInput.trim()) {
      navigate("/symptom-checker", {
        state: { initialSymptoms: symptomInput },
      });
    }
  };

  const getPatientName = (id: string) => {
    return patients.find((p) => p.id === id)?.name || "Unknown Patient";
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Welcome, Dr. {doctor?.name.split(" ")[0]}
          </h1>
          <p className="text-slate-500 mt-1">
            Here is your clinical overview for today.
          </p>
        </div>
        <Button
          onClick={() => navigate("/patients")}
          className="shadow-md hover:shadow-lg transition-all rounded-full px-6 bg-teal-700 hover:bg-teal-800"
        >
          <Users className="mr-2 h-4 w-4" /> Manage Patients
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 shadow-sm border-slate-200/60 bg-gradient-to-br from-white to-slate-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-800">
              <Activity className="text-teal-700" size={20} />
              Clinical Documentation Assistant
            </CardTitle>
            <CardDescription>
              Generate a structured differential checklist and SOAP documentation support.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleQuickAnalyze}
              className="flex flex-col sm:flex-row gap-3"
            >
              <Input
                placeholder="e.g., 45yo male presenting with acute chest pain..."
                value={symptomInput}
                onChange={(e) => setSymptomInput(e.target.value)}
                className="flex-1 h-12 text-base shadow-sm"
              />
              <Button type="submit" className="h-12 px-8 shadow-sm w-full sm:w-auto">
                Analyze
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-teal-700 to-teal-900 text-white shadow-md border-none relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-20">
            <Lightbulb size={64} />
          </div>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-teal-50">
              <Lightbulb size={20} />
              Clinical Insight
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            {loadingTip ? (
              <div className="animate-pulse flex space-x-4">
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-2 bg-teal-400/50 rounded"></div>
                  <div className="h-2 bg-teal-400/50 rounded w-5/6"></div>
                </div>
              </div>
            ) : (
              <p className="text-teal-50 leading-relaxed font-medium">
                {latestTip?.content ||
                  "Ensure to review patient allergies before prescribing new medications."}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm border-slate-200/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                <History className="text-blue-700" size={20} />
                Recent Assessment
              </CardTitle>
              <CardDescription>Your last patient analysis</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/history")}
              className="text-teal-700 hover:text-teal-800 hover:bg-teal-50"
            >
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="pt-4">
            {recentCheck ? (
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">
                      Patient:{" "}
                      <span className="text-slate-900 font-semibold">
                        {getPatientName(recentCheck.patientId)}
                      </span>
                    </p>
                    <p className="text-slate-700 text-sm line-clamp-2 italic">
                      "{recentCheck.symptoms}"
                    </p>
                  </div>
                  <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-md shrink-0 ml-2">
                    {new Date(recentCheck.date).toLocaleDateString()}
                  </span>
                </div>

                {(recentCheck.prediction || (recentCheck as any).predictions?.length > 0) && (
                  <div className={`p-4 rounded-xl border ${recentCheck.prediction?.emergencyAlert ? 'bg-red-50/50 border-red-200' : 'bg-blue-50/50 border-blue-100'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert size={16} className={recentCheck.prediction?.emergencyAlert ? 'text-red-700' : 'text-blue-700'} />
                      <p className={`text-sm font-semibold ${recentCheck.prediction?.emergencyAlert ? 'text-red-900' : 'text-blue-900'}`}>
                        {recentCheck.prediction?.emergencyAlert ? 'Emergency Alert' : 'Top Differential (AI-Assisted)'}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-slate-900">
                      {recentCheck.prediction 
                        ? recentCheck.prediction.differentialChecklist[0]?.condition
                        : (recentCheck as any).predictions[0]?.disease}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          (recentCheck.prediction?.riskScore || 0) > 60 || (recentCheck as any).predictions?.[0]?.urgencyLevel === "High" || (recentCheck as any).predictions?.[0]?.urgencyLevel === "Critical"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {recentCheck.prediction ? `Risk Score: ${recentCheck.prediction.riskScore}` : `${(recentCheck as any).predictions[0]?.urgencyLevel} Risk`}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 flex flex-col items-center">
                <Activity size={32} className="text-slate-300 mb-3" />
                <p>No recent patient assessments.</p>
                <Button
                  variant="link"
                  onClick={() => navigate("/symptom-checker")}
                  className="mt-2 text-teal-700"
                >
                  Start an analysis
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200/60 bg-gradient-to-br from-slate-50 to-white">
          <CardHeader>
            <CardTitle className="text-lg text-slate-800">
              Practice Overview
            </CardTitle>
            <CardDescription>Summary of your clinical activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-bold text-teal-700 mb-1">
                  {patients.length}
                </span>
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Total Patients
                </span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-bold text-red-600 mb-1">
                  {
                    symptomHistory.filter((h) =>
                       (h.prediction && h.prediction.riskScore > 60) || 
                       ((h as any).predictions?.some((p: any) => p.urgencyLevel === "High" || p.urgencyLevel === "Critical"))
                    ).length
                  }
                </span>
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  High Risk Alerts
                </span>
              </div>
            </div>
            <div className="mt-6">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate("/analytics")}
              >
                View Detailed Analytics
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
