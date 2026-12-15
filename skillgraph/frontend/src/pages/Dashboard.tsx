import { useEffect, useState } from "react";
import { CheckCircle2, Flame, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import {
  AnalysisResponse,
  CareerRole,
  DictionarySkill,
  RoadmapResponse,
  StudentAnalyticsResponse,
} from "../types";
import Achievements from "../components/dashboard/Achievements";
import RecommendedSkills from "../components/dashboard/RecommendedSkills";
import RoadmapCard from "../components/dashboard/RoadmapCard";
import StatCard from "../components/dashboard/StatCard";
import SkillDetailPanel from "../components/graph/SkillDetailPanel";
import SkillGraph from "../components/graph/SkillGraph";
import { Card } from "../components/ui/Card";

export default function Dashboard() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapResponse | null>(null);
  const [analytics, setAnalytics] = useState<StudentAnalyticsResponse | null>(null);
  const [role, setRole] = useState<CareerRole | null>(null);
  const [dictionary, setDictionary] = useState<DictionarySkill[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        const [aRes, rRes, sRes, cRes] = await Promise.all([
          api.getLatestAnalysis(),
          api.getRoadmap(),
          api.getStudentAnalytics(),
          api.getCareers(),
        ]);
        if (!active) return;
        setAnalysis(aRes);
        setRoadmap(rRes);
        setAnalytics(sRes);
        setDictionary(cRes.skills_dictionary);
        setRole(cRes.roles.find((r) => r.id === aRes.role_id) ?? null);
      } catch (err) {
        if (!active) return;
        const msg = err instanceof ApiError ? err.message : "Failed to load dashboard data.";
        showToast(msg, "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [profile?.target_role_id, showToast]);

  const firstName = (profile?.display_name ?? "Student").split(" ")[0];
  const selectedSkill =
    analysis?.skills.find((s) => s.skill_id === selectedSkillId) ?? null;

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-72 rounded-2xl bg-white/10" />
        <div className="h-[340px] rounded-2xl bg-white/[0.05] border border-white/10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white/[0.05] border border-white/10" />
          ))}
        </div>
      </div>
    );
  }

  const sparkData =
    analytics?.history?.map((h) => ({ val: h.readiness })) ?? [{ val: analysis?.readiness ?? 0 }];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {firstName}! 👋
          </h1>
          <p className="text-sm text-[#9A9AA5] mt-1">
            Let&apos;s explore your skill graph and build your dream career.
          </p>
        </div>
        {analysis && (
          <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] border border-white/10 px-3.5 py-1.5 text-xs text-[#F6D27A]">
            <Sparkles className="h-3.5 w-3.5" />
            Target: <span className="font-semibold text-white">{analysis.role_name}</span>
          </div>
        )}
      </div>

      {/* Hero Skill Graph */}
      {analysis && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">Interactive SkillGraph</h2>
              <span className="text-[11px] text-[#9A9AA5]">
                Click any skill node to inspect prerequisites &amp; learning resources
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#9A9AA5]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> Strong (70%+)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Needs work
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" /> Missing
              </span>
            </div>
          </div>

          <SkillGraph
            studentName={profile?.display_name ?? "You"}
            analysis={analysis}
            role={role}
            selectedSkillId={selectedSkillId}
            onSelectSkill={(id) => setSelectedSkillId(id)}
          />

          <p className="text-xs text-[#9A9AA5] px-1">
            <span className="text-[#E9B44C] font-semibold">AI Insight:</span> {analysis.summary}
          </p>
        </Card>
      )}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Overall Progress"
          value={`${analytics?.overall_progress ?? 0}%`}
          delta="+12%"
          icon={<TrendingUp className="h-4 w-4" />}
          progress={analytics?.overall_progress ?? 0}
          barColor="crimson"
        />

        <StatCard
          title="Skills Mastered"
          value={`${analytics?.skills_mastered ?? 0}/${analytics?.total_skills ?? 0}`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          extra={
            <div className="h-10 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkData}>
                  <Line
                    type="monotone"
                    dataKey="val"
                    stroke="#E9B44C"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          }
        />

        <StatCard
          title="Study Streak"
          value={`${analytics?.streak ?? 0} Days`}
          icon={<Flame className="h-4 w-4" />}
          footnote="Keep completing steps daily to maintain momentum."
        />

        <StatCard
          title="Career Readiness"
          value={`${analysis?.readiness ?? 0}%`}
          delta="+8%"
          icon={<ShieldCheck className="h-4 w-4" />}
          progress={analysis?.readiness ?? 0}
          barColor="gold"
          footnote="Estimate for guidance, not an industry assessment."
        />
      </div>

      {/* 3 Bottom Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <RoadmapCard steps={roadmap?.steps ?? []} />
        <RecommendedSkills
          skills={analysis?.skills ?? []}
          onSelectSkill={(id) => setSelectedSkillId(id)}
        />
        <Achievements earned={analytics?.achievements ?? profile?.achievements ?? []} />
      </div>

      {/* Node Inspector Drawer */}
      <SkillDetailPanel
        skill={selectedSkill}
        allSkills={analysis?.skills ?? []}
        dictionary={dictionary}
        onClose={() => setSelectedSkillId(null)}
        onSelectSkillId={(id) => setSelectedSkillId(id)}
      />
    </div>
  );
}
