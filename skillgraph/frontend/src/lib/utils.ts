import { SkillStatus } from "../types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function statusMeta(status: SkillStatus): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  switch (status) {
    case "strong":
      return {
        label: "Strong",
        color: "text-[#22C55E]",
        bg: "bg-[#22C55E]/15",
        border: "border-[#22C55E]/40",
      };
    case "intermediate":
      return {
        label: "Intermediate",
        color: "text-[#F59E0B]",
        bg: "bg-[#F59E0B]/15",
        border: "border-[#F59E0B]/40",
      };
    case "needs_work":
      return {
        label: "Needs work",
        color: "text-[#F59E0B]",
        bg: "bg-[#F59E0B]/15",
        border: "border-[#F59E0B]/40",
      };
    case "missing":
      return {
        label: "Missing",
        color: "text-[#EF4444]",
        bg: "bg-[#EF4444]/15",
        border: "border-[#EF4444]/40",
      };
  }
}
