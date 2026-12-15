import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { AnalysisResponse, CohortAnalyticsResponse, StudentAnalyticsResponse } from "../types";
import { Card } from "../components/ui/Card";

export default function Analytics() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const isOfficer = profile?.role === "officer";

  const [loading, setLoading] = useState(true);
  const [studentData, setStudentData] = useState<StudentAnalyticsResponse | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [cohort, setCohort] = useState<CohortAnalyticsResponse | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        if (isOfficer) {
          const cRes = await api.getCohortAnalytics();
          setCohort(cRes);
        } else {
          const [sRes, aRes] = await Promise.all([
            api.getStudentAnalytics(),
            api.getLatestAnalysis(),
          ]);
          setStudentData(sRes);
          setAnalysis(aRes);
        }
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : "Failed to load analytics.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [isOfficer, showToast]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-60 rounded-xl bg-white/10" />
        <div className="grid md:grid-cols-2 gap-4">
          <div className="h-72 rounded-2xl bg-white/[0.05]" />
          <div className="h-72 rounded-2xl bg-white/[0.05]" />
        </div>
      </div>
    );
  }

  if (isOfficer && cohort) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Placement Cohort Skill Gaps</h1>
            <p className="text-sm text-[#9A9AA5]">
              Aggregate read-only view of the most common skill gaps across students.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E9B44C]/15 border border-[#E9B44C]/40 px-4 py-1.5 text-xs font-semibold text-[#F6D27A]">
            <Users className="h-4 w-4" />
            {cohort.students} Students · Avg Readiness {cohort.avg_readiness}%
          </div>
        </div>

        <Card className="space-y-4">
          <h2 className="text-sm font-semibold text-white">
            Most Common Missing / Weak Skills
          </h2>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohort.top_gaps} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="skill" stroke="#9A9AA5" fontSize={12} />
                <YAxis stroke="#9A9AA5" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#14141A",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "12px",
                    color: "#F4F4F6",
                  }}
                />
                <Bar dataKey="missing_count" name="Students with Gap" fill="#B3263F" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    );
  }

  const radarData =
    analysis?.skills.map((s) => ({
      skill: s.name,
      current: s.level,
      required: s.required,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Progress &amp; Skill Analytics</h1>
        <p className="text-sm text-[#9A9AA5]">
          Track readiness growth over time and compare your skill profile against target benchmarks.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="text-sm font-semibold text-white">Career Readiness Over Time</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={studentData?.history ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="#9A9AA5" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#9A9AA5" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#14141A",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="readiness"
                  name="Readiness %"
                  stroke="#E9B44C"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#F6D27A" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-sm font-semibold text-white">Skills vs Target Radar</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                data={radarData}
                outerRadius="66%"
                margin={{ top: 12, right: 36, bottom: 12, left: 36 }}
              >
                <PolarGrid stroke="rgba(255,255,255,0.12)" />
                <PolarAngleAxis dataKey="skill" stroke="#9A9AA5" fontSize={11} />
                <Radar
                  name="Your Level"
                  dataKey="current"
                  stroke="#E9B44C"
                  fill="#E9B44C"
                  fillOpacity={0.35}
                />
                <Radar
                  name="Target"
                  dataKey="required"
                  stroke="#B3263F"
                  fill="#B3263F"
                  fillOpacity={0.18}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#14141A",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
