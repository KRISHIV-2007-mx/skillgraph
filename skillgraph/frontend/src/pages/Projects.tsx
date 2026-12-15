import { useEffect, useState } from "react";
import { Check, Clock, FolderGit2, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { CareerRole, ProjectItem } from "../types";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export default function Projects() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [selectedRole, setSelectedRole] = useState(
    profile?.target_role_id || "cybersecurity_analyst"
  );
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await api.getCareers();
        setRoles(res.roles);
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const res = await api.getProjects(selectedRole);
        setProjects(res.projects);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : "Failed to load projects.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedRole, showToast]);

  const handleAdd = async (projectId: string) => {
    if (addingId) return;
    setAddingId(projectId);
    try {
      await api.addProjectToRoadmap(projectId);
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, added_to_roadmap: true } : p))
      );
      showToast("Project added to your Learning Roadmap!", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not add project.", "error");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Recommended Portfolio Projects</h1>
          <p className="text-sm text-[#9A9AA5]">
            Hands-on builds ranked to close your current skill gaps and strengthen your resume.
          </p>
        </div>

        <select
          aria-label="Filter projects by role"
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          className="rounded-full bg-[#14141A] border border-white/15 px-4 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#E9B44C]"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-white/[0.05]" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((proj) => (
            <Card key={proj.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center">
                    <FolderGit2 className="h-4 w-4 text-[#E9B44C]" />
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      proj.difficulty === "Advanced"
                        ? "bg-[#B3263F]/25 text-[#FCA5A5]"
                        : proj.difficulty === "Intermediate"
                        ? "bg-[#F59E0B]/20 text-[#FCD34D]"
                        : "bg-[#22C55E]/20 text-[#22C55E]"
                    }`}
                  >
                    {proj.difficulty}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-semibold text-white">{proj.title}</h2>
                  <p className="text-xs text-[#9A9AA5] mt-1">{proj.description}</p>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-[#9A9AA5]">
                  <Clock className="h-3.5 w-3.5 text-[#E9B44C]" />
                  Est. {proj.duration_hours} hours
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {proj.skills.map((sid) => (
                    <span
                      key={sid}
                      className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[#F6D27A]"
                    >
                      {sid.replace("_", " ")}
                    </span>
                  ))}
                </div>
              </div>

              <Button
                variant={proj.added_to_roadmap ? "outline" : "gold"}
                size="sm"
                disabled={proj.added_to_roadmap}
                loading={addingId === proj.id}
                onClick={() => void handleAdd(proj.id)}
              >
                {proj.added_to_roadmap ? (
                  <>
                    <Check className="h-4 w-4 text-[#22C55E]" /> Added to roadmap
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" /> Add to roadmap
                  </>
                )}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
