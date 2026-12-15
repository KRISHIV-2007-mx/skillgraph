import { Handle, NodeProps, Position } from "@xyflow/react";
import { User } from "lucide-react";

export interface YouNodeData extends Record<string, unknown> {
  name: string;
  readiness: number;
}

export default function YouNode({ data }: NodeProps) {
  const nodeData = data as YouNodeData;
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl bg-[#14141A] border-2 border-[#E9B44C] shadow-[0_0_24px_rgba(233,180,76,0.28)] min-w-[110px]">
      <div className="h-10 w-10 rounded-full gold-gradient flex items-center justify-center text-[#0B0B0F]">
        <User className="h-5 w-5" />
      </div>
      <p className="text-xs font-semibold text-white truncate max-w-[100px]">{nodeData.name}</p>
      <span className="text-[11px] font-bold text-[#F6D27A]">{nodeData.readiness}% Ready</span>
      <Handle type="source" position={Position.Right} className="!bg-[#E9B44C] !w-2.5 !h-2.5" />
    </div>
  );
}
