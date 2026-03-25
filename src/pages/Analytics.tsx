import React, { useMemo } from "react";
import { BarChart3, TrendingUp, AlertCircle, Activity } from "lucide-react";
import { useStore } from "../store/useStore";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export default function Analytics() {
  const { symptomHistory, visits } = useStore();

  const riskData = useMemo(() => {
    const counts = { Low: 0, Moderate: 0, High: 0, Critical: 0 };
    
    // Legacy symptomHistory
    symptomHistory.forEach((check) => {
      if (check.prediction?.differentialChecklist && check.prediction.differentialChecklist.length > 0) {
        counts[check.prediction.differentialChecklist[0].urgency as keyof typeof counts]++;
      }
    });

    // New visits collection
    visits.forEach((visit) => {
      const score = visit.riskScore || 0;
      if (score >= 8) counts.Critical++;
      else if (score >= 6) counts.High++;
      else if (score >= 3) counts.Moderate++;
      else counts.Low++;
    });

    return [
      { name: "Low", value: counts.Low, color: "#10b981" },
      { name: "Moderate", value: counts.Moderate, color: "#eab308" },
      { name: "High", value: counts.High, color: "#f97316" },
      { name: "Critical", value: counts.Critical, color: "#ef4444" },
    ].filter((d) => d.value > 0);
  }, [symptomHistory, visits]);

  const diseaseData = useMemo(() => {
    const counts: Record<string, number> = {};
    
    symptomHistory.forEach((check) => {
      if (check.prediction?.differentialChecklist && check.prediction.differentialChecklist.length > 0) {
        const disease = check.prediction.differentialChecklist[0].condition;
        counts[disease] = (counts[disease] || 0) + 1;
      }
    });

    visits.forEach((visit) => {
      if (visit.diagnosis) {
        counts[visit.diagnosis] = (counts[visit.diagnosis] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [symptomHistory, visits]);

  const activityData = useMemo(() => {
    const counts: Record<string, number> = {};
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }).reverse();

    symptomHistory.forEach((check) => {
      const date = new Date(check.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      counts[date] = (counts[date] || 0) + 1;
    });

    visits.forEach((visit) => {
      const date = new Date(visit.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      counts[date] = (counts[date] || 0) + 1;
    });

    return last7Days.map((date) => ({
      date,
      checks: counts[date] || 0,
    }));
  }, [symptomHistory, visits]);

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-emerald-100 p-3 rounded-xl text-emerald-800">
          <BarChart3 size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Practice Analytics
          </h1>
          <p className="text-slate-500 mt-1">
            Visualize patient assessment trends and risk distributions.
          </p>
        </div>
      </div>

      {(symptomHistory.length === 0 && visits.length === 0) ? (
        <Card className="shadow-sm border-slate-200/60 bg-slate-50/50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="bg-slate-200 p-4 rounded-full text-slate-400 mb-2">
              <Activity size={48} strokeWidth={1.5} />
            </div>
            <h3 className="text-xl font-semibold text-slate-700">
              Not Enough Data
            </h3>
            <p className="text-slate-500 max-w-sm">
              Complete a few clinical assessments to see practice analytics and
              trends.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Risk Distribution */}
          <Card className="shadow-sm border-slate-200/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <AlertCircle size={20} className="text-teal-700" />
                Risk Level Distribution
              </CardTitle>
              <CardDescription>
                Frequency of urgency levels across all patients
              </CardDescription>
            </CardHeader>
            <CardContent className="h-80 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {riskData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconType="circle"
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Top Predicted Diseases */}
          <Card className="shadow-sm border-slate-200/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Activity size={20} className="text-blue-700" />
                Top Differentials
              </CardTitle>
              <CardDescription>
                Most frequent clinical predictions
              </CardDescription>
            </CardHeader>
            <CardContent className="h-80 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={diseaseData}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    stroke="#64748b"
                    fontSize={12}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={100}
                    stroke="#64748b"
                    fontSize={12}
                    tick={{ fill: "#475569" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="#0f766e"
                    radius={[0, 4, 4, 0]}
                    barSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Activity Trend */}
          <Card className="md:col-span-2 shadow-sm border-slate-200/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <TrendingUp size={20} className="text-emerald-700" />
                Assessment Activity (Last 7 Days)
              </CardTitle>
              <CardDescription>
                Number of clinical assessments performed daily
              </CardDescription>
            </CardHeader>
            <CardContent className="h-80 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activityData}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#64748b"
                    fontSize={12}
                    tickMargin={10}
                  />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Bar
                    dataKey="checks"
                    fill="#1d4ed8"
                    radius={[4, 4, 0, 0]}
                    barSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
