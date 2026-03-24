import React from "react";
import {
  History as HistoryIcon,
  Calendar,
  Activity,
  ChevronRight,
  User,
} from "lucide-react";
import { useStore } from "../store/useStore";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { useNavigate } from "react-router-dom";

export default function History() {
  const { symptomHistory, patients } = useStore();
  const navigate = useNavigate();

  const getPatientName = (id: string) => {
    return patients.find((p) => p.id === id)?.name || "Unknown Patient";
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-blue-100 p-3 rounded-xl text-blue-800">
          <HistoryIcon size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Clinical Records
          </h1>
          <p className="text-slate-500 mt-1">
            Review past patient assessments and AI predictions.
          </p>
        </div>
      </div>

      {symptomHistory.length === 0 ? (
        <Card className="shadow-sm border-slate-200/60 bg-slate-50/50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="bg-slate-200 p-4 rounded-full text-slate-400 mb-2">
              <Activity size={48} strokeWidth={1.5} />
            </div>
            <h3 className="text-xl font-semibold text-slate-700">
              No Records Found
            </h3>
            <p className="text-slate-500 max-w-sm">
              You haven't performed any clinical assessments yet.
            </p>
            <Button
              onClick={() => navigate("/symptom-checker")}
              className="mt-4 shadow-sm bg-teal-700 hover:bg-teal-800"
            >
              Start Assessment
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {symptomHistory.map((check) => (
            <Card
              key={check.id}
              className="shadow-sm border-slate-200/60 hover:shadow-md transition-shadow group"
            >
              <CardContent className="p-0">
                <div className="flex flex-col md:flex-row md:items-center p-4 md:p-6 gap-4 md:gap-6">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-4 text-sm text-slate-500 mb-1">
                      <span className="flex items-center gap-1 font-medium text-slate-700">
                        <User size={16} /> {getPatientName(check.patientId)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={16} />
                        {new Date(check.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="text-slate-700 italic line-clamp-2">
                      "{check.symptoms}"
                    </p>
                  </div>

                  <div className="flex-1 md:border-l md:border-slate-100 md:pl-6 space-y-3">
                    <p className="text-sm font-medium text-slate-500">
                      Top Differential
                    </p>
                    {check.prediction?.differentialChecklist && check.prediction.differentialChecklist.length > 0 ? (
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-slate-900">
                          {check.prediction.differentialChecklist[0].condition}
                        </span>
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                            check.prediction.differentialChecklist[0].urgency === "Low"
                              ? "bg-green-50 text-green-800 border-green-200"
                              : check.prediction.differentialChecklist[0].urgency === "Moderate"
                                ? "bg-yellow-50 text-yellow-800 border-yellow-200"
                                : check.prediction.differentialChecklist[0].urgency === "High"
                                  ? "bg-orange-50 text-orange-800 border-orange-200"
                                  : "bg-red-50 text-red-800 border-red-200"
                          }`}
                        >
                          {check.prediction.differentialChecklist[0].urgency}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">
                        No prediction available
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => navigate(`/patients/${check.patientId}`)}
                      className="text-slate-400 group-hover:text-teal-700 transition-colors"
                      title="View Patient Profile"
                    >
                      <ChevronRight size={20} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
