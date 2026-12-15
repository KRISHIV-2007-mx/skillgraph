import { Handle, NodeProps, Position } from "@xyflow/react";
import { ArrowRight, Shield } from "lucide-react";

export interface RoleNodeData extends Record<string, unknown> {
  roleName: string;
  matchPercent: number;
  topCompanies: string[];
  onExplore: () => void;
}

export default function RoleNode({ data }: NodeProps) {
  const nodeData = data as RoleNodeData;
  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#1B1520] via-[#14141A] to-[#1A1216] border-2 border-[#E9B44C]/70 p-4 shadow-[0_0_30px_rgba(179,38,63,0.28)] w-[220px] space-y-2.5">
      <Handle type="target" position={Position.Left} className="!bg-[#F6D27A] !w-2.5 !h-2.5" />
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#F6D27A]">
          <Shield className="h-3.5 w-3.5" /> Your Dream Job
        </span>
        <span className="rounded-full bg-[#22C55E]/20 border border-[#22C55E]/40 px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
          {nodeData.matchPercent}% Match
        </span>
      </div>
      <h3 className="text-sm font-bold text-white leading-snug">{nodeData.roleName}</h3>
      <div className="space-y-1">
        <p className="text-[10px] text-[#9A9AA5]">Top Companies</p>
        <div className="flex flex-wrap gap-1">
          {nodeData.topCompanies.slice(0, 4).map((c) => (
            <span
              key={c}
              className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[#F4F4F6]"
            >
              {c}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          nodeData.onExplore();
        }}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-full gold-gradient text-[#0B0B0F] py-1.5 text-xs font-semibold hover:brightness-105 transition"
      >
        Explore Career <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
