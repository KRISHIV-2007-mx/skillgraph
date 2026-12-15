import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BarChart2, Briefcase, CheckCircle2, Code2, Search, Shield, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { CareerRole, DictionarySkill } from "../types";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

function RoleIcon({ icon }: { icon: string }) {
  switch (icon) {
    case "code":
      return <Code2 className="h-5 w-5 text-[#E9B44C]" />;
    case "chart":
      return <BarChart2 className="h-5 w-5 text-[#E9B44C]" />;
    default:
      return <Shield className="h-5 w-5 text-[#E9B44C]" />;
  }
}

export default function CareerExplorer() {
  const { profile, setProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [dictionary, setDictionary] = useState<DictionarySkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [selectedRole, setSelectedRole] = useState<CareerRole | null>(null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const res = await api.getCareers();
        setRoles(res.roles);
        setDictionary(res.skills_dictionary);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : "Failed to load roles.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  const openRoleDetail = async (roleId: string) => {
    try {
      const detail = await api.getCareer(roleId);
      setSelectedRole(detail);
    } catch {
      showToast("Could not load role details.", "error");
    }
  };

  const handleSetTarget = async (roleId: string) => {
    if (switching) return;
    setSwitching(true);
    try {
      const updated = await api.updateProfile({ target_role_id: roleId });
      setProfile(updated);
      await api.runAnalysis(roleId);
      await api.generateRoadmap();
      showToast("Target career updated! SkillGraph recalculated.", "success");
      setSelectedRole(null);
      navigate("/dashboard");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not update target role.", "error");
    } finally {
      setSwitching(false);
    }
  };

  const q = query.trim().toLowerCase();
  const filtered = roles.filter((r) => {
    if (!q) return true;
    const reqNames = r.required
      .map((req) => dictionary.find((d) => d.id === req.skill_id)?.name ?? req.skill_id)
      .join(" ")
      .toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.top_companies.some((c) => c.toLowerCase().includes(q)) ||
      reqNames.includes(q)
    );
  });

  const userSkillMap = new Map(
    (profile?.skills ?? []).map((s) => [s.skill_id, s.level])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Career Explorer</h1>
          <p className="text-sm text-[#9A9AA5]">
            Inspect industry skill benchmarks and compare them against your current profile.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#9A9AA5] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              setSearchParams(val ? { q: val } : {});
            }}
            placeholder="Filter roles, skills, companies..."
            className="w-full rounded-full bg-white/[0.04] border border-white/10 pl-10 pr-4 py-2 text-xs text-white placeholder:text-[#9A9AA5] focus:outline-none focus:ring-2 focus:ring-[#E9B44C]/60"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-white/[0.05]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="text-center py-12 space-y-3">
          <p className="text-sm text-[#9A9AA5]">No roles matched &ldquo;{query}&rdquo;.</p>
          <Button variant="outline" size="sm" onClick={() => setQuery("")}>
            Clear filter
          </Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((role) => {
            const isTarget = profile?.target_role_id === role.id;
            return (
              <Card
                key={role.id}
                className={`flex flex-col justify-between gap-5 transition hover:border-[#E9B44C]/40 ${
                  isTarget ? "border-[#E9B44C]/60 bg-[#B3263F]/10" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center">
                      <RoleIcon icon={role.icon} />
                    </div>
                    {isTarget && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#22C55E]">
                        <CheckCircle2 className="h-3 w-3" /> Current Target
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white">{role.name}</h2>
                    <p className="text-xs text-[#9A9AA5] mt-1">{role.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="rounded-xl bg-white/[0.03] p-2.5 border border-white/[0.07]">
                      <p className="text-[10px] text-[#9A9AA5]">Salary Range</p>
                      <p className="font-semibold text-white mt-0.5">{role.salary_range}</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] p-2.5 border border-white/[0.07]">
                      <p className="text-[10px] text-[#9A9AA5]">Demand · Skills</p>
                      <p className="font-semibold text-[#F6D27A] mt-0.5">
                        {role.demand} · {role.required_count}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {role.top_companies.map((c) => (
                      <span
                        key={c}
                        className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[#F4F4F6]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => void openRoleDetail(role.id)}
                  >
                    Compare with my skills
                  </Button>
                  {!isTarget && (
                    <Button
                      size="sm"
                      loading={switching}
                      onClick={() => void handleSetTarget(role.id)}
                    >
                      Set as target
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Role Detail Drawer */}
      {selectedRole && (
        <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-md bg-[#121218]/95 border-l border-white/15 p-6 shadow-2xl backdrop-blur-xl flex flex-col gap-5 overflow-y-auto">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs text-[#E9B44C] font-semibold">
                <Briefcase className="h-3.5 w-3.5" /> Role Benchmark
              </div>
              <h2 className="text-xl font-bold text-white">{selectedRole.name}</h2>
              <p className="text-xs text-[#9A9AA5]">{selectedRole.description}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRole(null)}
              aria-label="Close role drawer"
              className="p-1.5 rounded-full bg-white/[0.05] text-[#9A9AA5] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">
              Your Skills vs Required Level
            </p>
            {selectedRole.required.map((req) => {
              const mine = userSkillMap.get(req.skill_id) ?? 0;
              const met = mine >= req.required;
              return (
                <div
                  key={req.skill_id}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white">
                      {req.name ?? req.skill_id}
                    </span>
                    <span className={met ? "text-[#22C55E]" : "text-[#F59E0B]"}>
                      {mine}% / {req.required}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden relative">
                    <div
                      className={`h-full rounded-full ${met ? "bg-[#22C55E]" : "gold-gradient"}`}
                      style={{ width: `${mine}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white"
                      style={{ left: `${req.required}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-auto pt-4 border-t border-white/10">
            <Button
              className="w-full"
              loading={switching}
              onClick={() => void handleSetTarget(selectedRole.id)}
            >
              Set {selectedRole.name} as target
            </Button>
          </div>
        </aside>
      )}
    </div>
  );
}
