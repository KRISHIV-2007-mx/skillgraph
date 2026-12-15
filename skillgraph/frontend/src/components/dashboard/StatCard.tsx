import { ReactNode } from "react";
import { Card } from "../ui/Card";

interface StatCardProps {
  title: string;
  value: string;
  delta?: string;
  icon: ReactNode;
  progress?: number;
  barColor?: "gold" | "crimson";
  footnote?: string;
  extra?: ReactNode;
}

export default function StatCard({
  title,
  value,
  delta,
  icon,
  progress,
  barColor = "gold",
  footnote,
  extra,
}: StatCardProps) {
  return (
    <Card className="flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#9A9AA5]">{title}</span>
        <div className="h-8 w-8 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#E9B44C]">
          {icon}
        </div>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{value}</span>
        {delta && (
          <span className="text-xs font-semibold text-[#22C55E] bg-[#22C55E]/15 px-2 py-0.5 rounded-full">
            {delta}
          </span>
        )}
      </div>

      {typeof progress === "number" && (
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              barColor === "crimson" ? "bg-[#B3263F]" : "gold-gradient"
            }`}
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      )}

      {extra}

      {footnote && <p className="text-[11px] text-[#9A9AA5] leading-tight">{footnote}</p>}
    </Card>
  );
}
