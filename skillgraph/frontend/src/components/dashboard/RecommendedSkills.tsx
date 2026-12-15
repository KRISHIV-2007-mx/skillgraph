import { AlertTriangle } from "lucide-react";
import { AnalyzedSkill } from "../../types";
import { Card } from "../ui/Card";

export default function RecommendedSkills({
  skills,
  onSelectSkill,
}: {
  skills: AnalyzedSkill[];
  onSelectSkill: (skillId: string) => void;
}) {
  const gaps = [...skills]
    .filter((s) => s.level < s.required)
    .sort((a, b) => b.weight * (b.required - b.level) - a.weight * (a.required - a.level))
    .slice(0, 4);

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Recommended Skills</h2>
        <span className="text-[11px] text-[#9A9AA5]">Priority Gaps</span>
      </div>

      {gaps.length === 0 ? (
        <p className="text-xs text-[#22C55E]">
          All required skills meet target benchmarks for this role!
        </p>
      ) : (
        <div className="space-y-2.5">
          {gaps.map((sk) => {
            const highPriority = sk.weight >= 3 || sk.status === "missing";
            return (
              <button
                key={sk.skill_id}
                type="button"
                onClick={() => onSelectSkill(sk.skill_id)}
                className="w-full text-left rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] p-3 flex items-center justify-between gap-2 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-white/[0.05] flex items-center justify-center shrink-0">
                    <AlertTriangle
                      className={`h-4 w-4 ${highPriority ? "text-[#EF4444]" : "text-[#F59E0B]"}`}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{sk.name}</p>
                    <p className="text-[11px] text-[#9A9AA5]">
                      Current {sk.level}% · Target {sk.required}%
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full ${
                    highPriority
                      ? "bg-[#B3263F]/25 text-[#FCA5A5] border border-[#B3263F]/50"
                      : "bg-[#F59E0B]/15 text-[#FCD34D] border border-[#F59E0B]/40"
                  }`}
                >
                  {highPriority ? "High Priority" : "Medium Priority"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
