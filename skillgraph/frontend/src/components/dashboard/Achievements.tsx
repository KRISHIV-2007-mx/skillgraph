import { Award, Flame, Target } from "lucide-react";
import { Card } from "../ui/Card";

const BADGES = [
  {
    name: "Quiz Master",
    caption: "Master 2+ core role skills",
    icon: Award,
  },
  {
    name: "Consistency",
    caption: "7+ day active learning streak",
    icon: Flame,
  },
  {
    name: "Goal Achiever",
    caption: "Complete roadmap milestones",
    icon: Target,
  },
];

export default function Achievements({ earned }: { earned: string[] }) {
  const earnedSet = new Set(earned);

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Your Achievements</h2>
        <span className="text-[11px] text-[#F6D27A] font-medium">
          {earned.length} / {BADGES.length} Unlocked
        </span>
      </div>

      <div className="space-y-2.5">
        {BADGES.map(({ name, caption, icon: Icon }) => {
          const unlocked = earnedSet.has(name);
          return (
            <div
              key={name}
              className={`rounded-xl p-3 border flex items-center gap-3 transition ${
                unlocked
                  ? "bg-[#E9B44C]/10 border-[#E9B44C]/40"
                  : "bg-white/[0.02] border-white/[0.07] opacity-60"
              }`}
            >
              <div
                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                  unlocked ? "gold-gradient text-[#0B0B0F]" : "bg-white/10 text-[#9A9AA5]"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white">{name}</p>
                <p className="text-[11px] text-[#9A9AA5] truncate">{caption}</p>
              </div>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  unlocked ? "bg-[#22C55E]/20 text-[#22C55E]" : "bg-white/10 text-[#9A9AA5]"
                }`}
              >
                {unlocked ? "Earned" : "Locked"}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
