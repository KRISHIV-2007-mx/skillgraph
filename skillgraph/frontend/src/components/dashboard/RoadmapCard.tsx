import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock, Lock } from "lucide-react";
import { RoadmapStep } from "../../types";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export default function RoadmapCard({ steps }: { steps: RoadmapStep[] }) {
  const navigate = useNavigate();
  const visible = steps.slice(0, 4);

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Personalized Learning Roadmap</h2>
        <button
          type="button"
          onClick={() => navigate("/roadmap")}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#E9B44C] hover:text-[#F6D27A]"
        >
          View All <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="text-xs text-[#9A9AA5]">No roadmap steps yet. Run analysis to generate steps.</p>
      ) : (
        <div className="space-y-3">
          {visible.map((step) => {
            const isNext = step.status === "next_up";
            const isDone = step.status === "done";
            return (
              <div
                key={step.id}
                className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                  isNext
                    ? "bg-[#B3263F]/15 border-[#E9B44C]/40"
                    : "bg-white/[0.03] border-white/[0.08]"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 shrink-0">
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                    ) : isNext ? (
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#E9B44C] mt-1" />
                    ) : (
                      <Lock className="h-4 w-4 text-[#9A9AA5]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-semibold text-white truncate">{step.title}</p>
                      {isNext && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E9B44C]/20 text-[#F6D27A]">
                          Next Up
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#9A9AA5] flex items-center gap-2 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {step.duration_hours}h
                      </span>
                      <span>·</span>
                      <span>{step.level}</span>
                    </p>
                  </div>
                </div>

                {isNext && (
                  <Button
                    size="sm"
                    variant="crimson"
                    onClick={() => navigate(`/roadmap?skill=${encodeURIComponent(step.skill_id)}`)}
                  >
                    Start
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
