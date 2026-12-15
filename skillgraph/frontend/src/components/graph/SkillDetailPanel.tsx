import { useNavigate } from "react-router-dom";
import { ArrowRight, ExternalLink, Layers, X } from "lucide-react";
import { statusMeta } from "../../lib/utils";
import { AnalyzedSkill, DictionarySkill } from "../../types";
import { Button } from "../ui/Button";

interface SkillDetailPanelProps {
  skill: AnalyzedSkill | null;
  allSkills: AnalyzedSkill[];
  dictionary: DictionarySkill[];
  onClose: () => void;
  onSelectSkillId: (skillId: string) => void;
}

export default function SkillDetailPanel({
  skill,
  allSkills,
  dictionary,
  onClose,
  onSelectSkillId,
}: SkillDetailPanelProps) {
  const navigate = useNavigate();
  if (!skill) return null;

  const meta = statusMeta(skill.status);
  const prereqDetails = skill.prerequisites.map((pid) => {
    const analyzed = allSkills.find((s) => s.skill_id === pid);
    const dict = dictionary.find((d) => d.id === pid);
    return {
      id: pid,
      name: analyzed?.name ?? dict?.name ?? pid,
      level: analyzed?.level ?? 0,
      status: analyzed?.status ?? "missing",
      inGraph: Boolean(analyzed),
    };
  });

  return (
    <aside
      aria-label="Skill details"
      className="fixed inset-y-0 right-0 z-40 w-full max-w-sm bg-[#121218]/95 border-l border-white/15 p-6 shadow-2xl backdrop-blur-xl flex flex-col gap-5 overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${meta.bg} ${meta.color} ${meta.border}`}
          >
            {meta.label}
          </span>
          <h2 className="text-xl font-bold text-white mt-2">{skill.name}</h2>
          <p className="text-xs text-[#9A9AA5] capitalize">Category: {skill.category}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close skill panel"
          className="p-1.5 rounded-full bg-white/[0.05] text-[#9A9AA5] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Level vs Required */}
      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
        <div className="flex justify-between text-xs">
          <span className="text-[#9A9AA5]">Your level</span>
          <span className="font-semibold text-white">
            {skill.level}% <span className="text-[#9A9AA5]">/ {skill.required}% target</span>
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-white/10 overflow-hidden relative">
          <div
            className="h-full rounded-full gold-gradient transition-all"
            style={{ width: `${skill.level}%` }}
          />
          <div
            title={`Required: ${skill.required}%`}
            className="absolute top-0 bottom-0 w-0.5 bg-white"
            style={{ left: `${skill.required}%` }}
          />
        </div>
        <p className="text-[11px] text-[#9A9AA5]">
          Weight in role readiness: <span className="text-[#F6D27A] font-semibold">{skill.weight}x</span>
        </p>
      </div>

      {/* Prerequisites */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white uppercase tracking-wider">
          <Layers className="h-3.5 w-3.5 text-[#E9B44C]" />
          Prerequisites ({prereqDetails.length})
        </div>
        {prereqDetails.length === 0 ? (
          <p className="text-xs text-[#9A9AA5]">No prerequisites — you can start this skill directly.</p>
        ) : (
          <div className="space-y-2">
            {prereqDetails.map((p) => {
              const pMeta = statusMeta(p.status);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => p.inGraph && onSelectSkillId(p.id)}
                  className="w-full text-left rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 px-3.5 py-2.5 flex items-center justify-between transition"
                >
                  <div>
                    <p className="text-xs font-medium text-white">{p.name}</p>
                    <p className={`text-[11px] ${pMeta.color}`}>{pMeta.label}</p>
                  </div>
                  <span className="text-xs font-bold text-[#F6D27A]">{p.level}%</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Resources */}
      {skill.resources.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-white uppercase tracking-wider">
            Recommended Resources
          </p>
          <div className="space-y-2">
            {skill.resources.map((r) => (
              <a
                key={r.url}
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 px-3.5 py-2.5 text-xs text-[#F4F4F6] transition"
              >
                <span className="truncate">{r.title}</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#E9B44C] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-white/10">
        <Button
          className="w-full"
          onClick={() => {
            onClose();
            navigate(`/roadmap?skill=${encodeURIComponent(skill.skill_id)}`);
          }}
        >
          Start learning <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </aside>
  );
}
