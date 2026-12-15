import { Loader2 } from "lucide-react";

export default function Spinner({ fullscreen = false, label = "Loading..." }: { fullscreen?: boolean; label?: string }) {
  if (fullscreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#0B0B0F] text-[#F4F4F6]">
        <Loader2 className="h-8 w-8 animate-spin text-[#E9B44C]" aria-hidden="true" />
        <span className="text-sm text-[#9A9AA5]">{label}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center p-6">
      <Loader2 className="h-6 w-6 animate-spin text-[#E9B44C]" aria-label={label} />
    </div>
  );
}
