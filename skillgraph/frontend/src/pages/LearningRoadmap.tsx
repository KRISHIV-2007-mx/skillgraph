import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flag,
  Lock,
  RefreshCw,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { RoadmapResponse } from "../types";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export default function LearningRoadmap() {
  const [searchParams] = useSearchParams();
  const focusSkill = searchParams.get("skill");
  const { showToast } = useToast();

  const [roadmap, setRoadmap] = useState<RoadmapResponse | null>(null);
  const [readiness, setReadiness] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rm, analysis] = await Promise.all([api.getRoadmap(), api.getLatestAnalysis()]);
      setRoadmap(rm);
      setReadiness(analysis.readiness);
      if (focusSkill) {
        const match = rm.steps.find((s) => s.skill_id === focusSkill);
        if (match) setExpandedId(match.id);
      } else {
        const nextStep = rm.steps.find((s) => s.status === "next_up");
        if (nextStep) setExpandedId(nextStep.id);
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to load roadmap.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSkill]);

  const handleToggleStep = async (stepId: string, done: boolean) => {
    if (updatingId) return;
    setUpdatingId(stepId);
    try {
      const updated = await api.patchRoadmapStep(stepId, done);
      setRoadmap(updated);
      const latest = await api.getLatestAnalysis();
      setReadiness(latest.readiness);
      if (done) {
        void confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
        showToast(`Step completed! Career Readiness is now ${latest.readiness}%.`, "success");
      } else {
        showToast("Step marked incomplete.", "info");
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update step.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRegenerate = async () => {
    if (regenerating) return;
    setRegenerating(true);
    try {
      const rm = await api.generateRoadmap();
      setRoadmap(rm);
      showToast("Roadmap regenerated from your latest gaps.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to regenerate roadmap.", "error");
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-white/10" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-white/[0.05]" />
        ))}
      </div>
    );
  }

  const completedCount = roadmap?.steps.filter((s) => s.status === "done").length ?? 0;
  const totalCount = roadmap?.steps.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Personalized Learning Roadmap</h1>
          <p className="text-sm text-[#9A9AA5]">
            Ordered by prerequisites so foundational skills unlock advanced topics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {readiness !== null && (
            <div className="rounded-full bg-white/[0.05] border border-[#E9B44C]/40 px-4 py-1.5 text-xs font-semibold text-[#F6D27A]">
              Readiness: {readiness}% · {completedCount}/{totalCount} steps
            </div>
          )}
          <Button variant="outline" size="sm" loading={regenerating} onClick={handleRegenerate}>
            <RefreshCw className="h-3.5 w-3.5" /> Regenerate
          </Button>
        </div>
      </div>

      {!roadmap || roadmap.steps.length === 0 ? (
        <Card className="text-center py-12 space-y-3">
          <p className="text-sm text-[#9A9AA5]">
            No remaining gap steps — you&apos;ve met every benchmark for this role!
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {roadmap.steps.map((step) => {
            const isExpanded = expandedId === step.id;
            const isDone = step.status === "done";
            const isNext = step.status === "next_up";
            const milestone = roadmap.milestones.find((m) => m.after_step === step.id);

            return (
              <div key={step.id} className="space-y-3">
                <Card
                  className={`transition ${
                    isNext
                      ? "border-[#E9B44C]/60 bg-[#B3263F]/10"
                      : isDone
                      ? "border-[#22C55E]/35"
                      : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : step.id)}
                      className="flex items-start gap-3 text-left flex-1"
                    >
                      <div className="mt-1 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                        ) : isNext ? (
                          <span className="inline-flex h-5 w-5 rounded-full gold-gradient text-[#0B0B0F] text-[11px] font-bold items-center justify-center">
                            {step.order}
                          </span>
                        ) : (
                          <Lock className="h-5 w-5 text-[#9A9AA5]" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-semibold text-white">{step.title}</h2>
                          {isNext && (
                            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E9B44C]/20 text-[#F6D27A]">
                              Next Up
                            </span>
                          )}
                          {isDone && (
                            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#22C55E]/20 text-[#22C55E]">
                              Completed
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9A9AA5] flex items-center gap-2.5">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" /> {step.duration_hours} hrs
                          </span>
                          <span>·</span>
                          <span>{step.level}</span>
                          <span>·</span>
                          <span className="text-[#F4F4F6]">{step.skill_name}</span>
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <Button
                        size="sm"
                        variant={isDone ? "outline" : isNext ? "crimson" : "outline"}
                        loading={updatingId === step.id}
                        onClick={() => void handleToggleStep(step.id, !isDone)}
                      >
                        {isDone ? "Undo" : "Mark complete"}
                      </Button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : step.id)}
                        aria-label={isExpanded ? "Collapse step details" : "Expand step details"}
                        className="p-2 rounded-full hover:bg-white/10 text-[#9A9AA5]"
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                      {step.why && <p className="text-xs text-[#F4F4F6]">{step.why}</p>}
                      {step.resources.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {step.resources.map((r) => (
                            <a
                              key={r.url}
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 px-3 py-1.5 text-xs text-[#F6D27A]"
                            >
                              {r.title} <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Card>

                {milestone && (
                  <div className="flex items-center gap-2 px-4 py-1.5 text-xs text-[#E9B44C]">
                    <Flag className="h-3.5 w-3.5" />
                    <span className="font-semibold">Milestone:</span> {milestone.title}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
