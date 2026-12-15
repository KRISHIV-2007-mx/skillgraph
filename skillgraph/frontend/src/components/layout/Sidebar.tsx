import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  ChevronDown,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Rocket,
  Settings,
  TrendingUp,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/Button";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/careers", label: "Career Explorer", icon: Compass },
  { to: "/roadmap", label: "Learning Roadmap", icon: Map },
  { to: "/projects", label: "Projects", icon: FolderGit2 },
  { to: "/analytics", label: "Analytics", icon: TrendingUp },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (profile?.display_name ?? "SG")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const content = (
    <div className="flex flex-col h-full w-[220px] bg-[#0E0E14]/95 border-r border-white/[0.08] p-4 backdrop-blur-xl">
      {/* Brand */}
      <div className="flex items-start justify-between mb-6">
        <NavLink to="/dashboard" onClick={onClose} className="space-y-1.5 group">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-white/[0.06] border border-[#E9B44C]/40 flex items-center justify-center">
              <BarChart3 className="h-4 w-4 text-[#E9B44C]" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              Skill<span className="text-[#E9B44C]">Graph</span>
            </span>
          </div>
          <p className="text-[10px] leading-tight text-[#9A9AA5]">
            From what you know to what the industry needs.
          </p>
        </NavLink>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="lg:hidden text-[#9A9AA5] hover:text-white p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="space-y-1 flex-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? "bg-[#B3263F]/20 text-white border border-[#E9B44C]/50 shadow-[0_0_18px_rgba(179,38,63,0.2)]"
                  : "text-[#9A9AA5] hover:text-white hover:bg-white/[0.04] border border-transparent"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-[#E9B44C]" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom Promo + User Chip */}
      <div className="space-y-3 pt-4 border-t border-white/[0.08]">
        <div className="rounded-2xl bg-gradient-to-br from-[#B3263F]/25 to-[#14141A] border border-white/10 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Rocket className="h-4 w-4 text-[#E9B44C]" />
            Level Up Your Career
          </div>
          <p className="text-[11px] text-[#9A9AA5] leading-snug">
            Compare your skill graph with top roles &amp; companies.
          </p>
          <Button
            size="sm"
            className="w-full"
            onClick={() => {
              onClose();
              navigate("/careers");
            }}
          >
            Explore Now
          </Button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="User menu"
            className="w-full flex items-center gap-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 p-2 text-left transition"
          >
            <div className="h-8 w-8 rounded-full gold-gradient text-[#0B0B0F] font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {profile?.display_name ?? "Student"}
              </p>
              <p className="text-[10px] text-[#9A9AA5] capitalize">
                {profile?.role === "officer" ? "Placement Officer" : "Student"}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#9A9AA5]" />
          </button>

          {menuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl bg-[#14141A] border border-white/15 p-1.5 shadow-2xl z-30">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#FCA5A5] hover:bg-white/10 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={onClose} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
