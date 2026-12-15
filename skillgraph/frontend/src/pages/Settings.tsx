import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileUp, LogOut, Save, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { CareerRole, UserSkill } from "../types";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";

export default function Settings() {
  const { profile, setProfile, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [degree, setDegree] = useState(profile?.education?.degree ?? "");
  const [college, setCollege] = useState(profile?.education?.college ?? "");
  const [year, setYear] = useState(profile?.education?.year ?? 3);
  const [targetRoleId, setTargetRoleId] = useState(
    profile?.target_role_id ?? "cybersecurity_analyst"
  );
  const [skills, setSkills] = useState<UserSkill[]>(profile?.skills ?? []);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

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

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        display_name: displayName.trim(),
        education: { degree: degree.trim(), year: Number(year) || 3, college: college.trim() },
        target_role_id: targetRoleId,
        skills: skills.map((s) => ({ name: s.name, level: s.level, source: s.source })),
      });
      setProfile(updated);
      await api.runAnalysis(targetRoleId);
      await api.generateRoadmap();
      showToast("Settings saved and SkillGraph updated.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to save settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (file: File) => {
    setUploading(true);
    try {
      const res = await api.uploadResume(file);
      const merged = new Map<string, UserSkill>();
      skills.forEach((s) => merged.set(s.name.toLowerCase(), s));
      res.skills.forEach((ext) => {
        merged.set(ext.name.toLowerCase(), {
          skill_id: ext.name.toLowerCase().replace(/\s+/g, "_"),
          name: ext.name,
          level: ext.level,
          source: "resume",
        });
      });
      setSkills(Array.from(merged.values()));
      showToast(`Imported ${res.skills.length} skills from resume. Click Save to apply.`, "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Resume upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteAccount();
      await signOut();
      showToast("Your account has been deleted.", "info");
      navigate("/login", { replace: true });
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not delete account.", "error");
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-[#9A9AA5]">
          Manage your profile, target career role, resume skills, and account.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-sm font-semibold text-white">Profile &amp; Target Role</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <div className="space-y-1.5">
              <label htmlFor="targetRole" className="block text-xs font-medium text-[#9A9AA5]">
                Target Career Role
              </label>
              <select
                id="targetRole"
                value={targetRoleId}
                onChange={(e) => setTargetRoleId(e.target.value)}
                className="w-full rounded-xl bg-[#14141A] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E9B44C]"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <Input
              label="Degree"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
            />
            <Input
              label="College"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
            />
            <Input
              label="Year"
              type="number"
              min={1}
              max={6}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-white hover:bg-white/10 cursor-pointer">
              <FileUp className="h-4 w-4 text-[#E9B44C]" />
              {uploading ? "Parsing PDF..." : "Re-upload Resume (PDF)"}
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleResumeUpload(f);
                }}
              />
            </label>

            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </div>
        </Card>
      </form>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#EF4444]/30">
        <div>
          <h2 className="text-sm font-semibold text-white">Session &amp; Danger Zone</h2>
          <p className="text-xs text-[#9A9AA5]">
            Sign out of this device or permanently remove your SkillGraph profile.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await signOut();
              navigate("/login", { replace: true });
            }}
          >
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
          {!confirmDelete ? (
            <Button variant="crimson" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" /> Delete account
            </Button>
          ) : (
            <Button variant="crimson" size="sm" onClick={() => void handleDeleteAccount()}>
              Confirm permanent delete
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
