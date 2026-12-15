import { Handle, NodeProps, Position } from "@xyflow/react";
import { AlertCircle, CheckCircle2, Code2, Cpu, Database, Shield } from "lucide-react";
import { AnalyzedSkill } from "../../types";

export interface SkillNodeData extends Record<string, unknown> {
  skill: AnalyzedSkill;
  selected: boolean;
  highlightedPrereq: boolean;
}

function CategoryIcon({ category }: { category: string }) {
  switch (category) {
    case "security":
      return <Shield className="h-3.5 w-3.5 text-[#E9B44C]" />;
    case "data":
      return <Database className="h-3.5 w-3.5 text-[#E9B44C]" />;
    case "infrastructure":
      return <Cpu className="h-3.5 w-3.5 text-[#E9B44C]" />;
    default:
      return <Code2 className="h-3.5 w-3.5 text-[#E9B44C]" />;
  }
}

export default function SkillNode({ data }: NodeProps) {
  const { skill, selected, highlightedPrereq } = data as SkillNodeData;

  const borderClass = selected
    ? "border-[#F6D27A] shadow-[0_0_22px_rgba(246,210,122,0.45)] scale-[1.03]"
    : highlightedPrereq
    ? "border-[#E9B44C] shadow-[0_0_16px_rgba(233,180,76,0.35)]"
    : skill.status === "strong"
    ? "border-[#22C55E]/50"
    : skill.status === "missing"
    ? "border-[#EF4444]/60"
    : "border-[#F59E0B]/50";

  return (
    <div
      className={`px-3.5 py-2 rounded-full bg-[#14141A]/95 border transition cursor-pointer flex items-center gap-2.5 min-w-[165px] ${borderClass}`}
    >
      <Handle type="target" position={Position.Left} className="!bg-[#E9B44C] !w-2 !h-2" />
      <CategoryIcon category={skill.category} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-white truncate">{skill.name}</p>
        <p className="text-[10px] text-[#9A9AA5]">{skill.level}%</p>
      </div>
      {skill.status === "strong" ? (
        <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0" aria-label="Strong skill" />
      ) : skill.status === "missing" ? (
        <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" aria-label="Missing skill" />
      ) : (
        <AlertCircle className="h-4 w-4 text-[#F59E0B] shrink-0" aria-label="Needs work" />
      )}
      <Handle type="source" position={Position.Right} className="!bg-[#E9B44C] !w-2 !h-2" />
    </div>
  );
}
