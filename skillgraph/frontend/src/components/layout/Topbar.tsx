import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Cloud, Menu, Search } from "lucide-react";

export default function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const [query, setQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/careers?q=${encodeURIComponent(q)}` : "/careers");
  };

  return (
    <header className="h-16 px-4 sm:px-6 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#0B0B0F]/80 backdrop-blur-md sticky top-0 z-20">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl bg-white/[0.04] border border-white/10 text-[#F4F4F6] hover:bg-white/10"
        >
          <Menu className="h-4 w-4" />
        </button>

        <form onSubmit={handleSearch} className="relative flex-1">
          <Search className="h-4 w-4 text-[#9A9AA5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search skills, roles, or companies..."
            aria-label="Search skills, roles, or companies"
            className="w-full rounded-full bg-white/[0.04] border border-white/10 pl-10 pr-4 py-2 text-xs sm:text-sm text-[#F4F4F6] placeholder:text-[#9A9AA5] focus:outline-none focus:ring-2 focus:ring-[#E9B44C]/60 focus:border-[#E9B44C]"
          />
        </form>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="relative p-2 rounded-full bg-white/[0.04] border border-white/10 text-[#F4F4F6] hover:bg-white/10 transition"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#B3263F]" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#14141A] border border-white/15 p-3.5 shadow-2xl text-xs space-y-2 z-30">
              <p className="font-semibold text-white">Roadmap Reminder</p>
              <p className="text-[#9A9AA5]">
                Complete your next prerequisite step to boost your Career Readiness score.
              </p>
            </div>
          )}
        </div>

        <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/10 px-3 py-1.5 text-xs text-[#F4F4F6]">
          <Cloud className="h-3.5 w-3.5 text-[#E9B44C]" />
          <span>Google Cloud</span>
        </div>
      </div>
    </header>
  );
}
