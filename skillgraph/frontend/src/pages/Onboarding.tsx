import { DragEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileUp,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { CareerRole, DictionarySkill } from "../types";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";

interface SkillDraft {
  name: string;
  level: number;
  source: "manual" | "resume";
  evidence?: string;
}

export default function Onboarding() {
  const { profile, setProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [skillDict, setSkillDict] = useState<DictionarySkill[]>([]);

  // Step 1: Education & Interests
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [degree, setDegree] = useState(profile?.education?.degree || "B.E. Computer Science");
  const [year, setYear] = useState(profile?.education?.year || 3);
  const [college, setCollege] = useState(profile?.education?.college || "");
  const [interestInput, setInterestInput] = useState(
    profile?.interests?.join(", ") || "security, cloud"
  );

  // Step 2: Skills & Resume
  const [skills, setSkills] = useState<SkillDraft[]>(
    profile?.skills?.length
      ? profile.skills.map((s) => ({ name: s.name, level: s.level, source: s.source }))
      : [
          { name: "Python", level: 70, source: "manual" },
          { name: "Networking", level: 50, source: "manual" },
        ]
  );
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState(60);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Step 3: Target Role
  const [targetRoleId, setTargetRoleId] = useState(
    profile?.target_role_id || "cybersecurity_analyst"
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await api.getCareers();
        setRoles(res.roles);
        setSkillDict(res.skills_dictionary);
      } catch {
        showToast("Could not load career catalog.", "error");
      }
    })();
  }, [showToast]);

  const addSkill = (nameToAdd: string, levelToAdd = newSkillLevel) => {
    const trimmed = nameToAdd.trim();
    if (!trimmed) return;
    setSkills((prev) => {
      const idx = prev.findIndex((s) => s.name.toLowerCase() === trimmed.toLowerCase());
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], level: levelToAdd };
        return copy;
      }
      return [...prev, { name: trimmed, level: levelToAdd, source: "manual" }];
    });
    setNewSkillName("");
  };

  const handleResumeFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      showToast("Please upload a PDF resume.", "error");
      return;
    }
    setUploading(true);
    try {
      const res = await api.uploadResume(file);
      if (res.education && !degree) {
        setDegree(res.education);
      }
      setSkills((prev) => {
        const merged = new Map<string, SkillDraft>();
        prev.forEach((s) => merged.set(s.name.toLowerCase(), s));
        res.skills.forEach((ext) => {
          merged.set(ext.name.toLowerCase(), {
            name: ext.name,
            level: ext.level,
            source: "resume",
            evidence: ext.evidence,
          });
        });
        return Array.from(merged.values());
      });
      showToast(
        `Extracted ${res.skills.length} skills from resume (${res.source}).`,
        "success"
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to parse resume.";
      showToast(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleResumeFile(file);
  };

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const interests = interestInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await api.updateProfile({
        display_name: displayName.trim() || undefined,
        education: { degree: degree.trim(), year: Number(year) || 3, college: college.trim() },
        interests,
        skills: skills.map((s) => ({ name: s.name, level: s.level, source: s.source })),
        target_role_id: targetRoleId,
        onboarded: true,
      });
      setProfile(updated);
      await api.runAnalysis(targetRoleId);
      await api.generateRoadmap();
      showToast("Your SkillGraph & roadmap are ready!", "success");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to save onboarding.";
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const suggestions = skillDict
    .filter(
      (d) =>
        newSkillName.trim() &&
        d.name.toLowerCase().includes(newSkillName.toLowerCase()) &&
        !skills.some((s) => s.name.toLowerCase() === d.name.toLowerCase())
    )
    .slice(0, 5);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#E9B44C] font-semibold">
              Step {step} of 3
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              {step === 1 && "Tell us about your background"}
              {step === 2 && "Add your current skills or resume"}
              {step === 3 && "Choose your target career role"}
            </h1>
          </div>
          <div className="flex items-center gap-2" aria-label="Onboarding progress">
            {[1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`h-2.5 rounded-full transition-all ${
                  dot === step
                    ? "w-8 gold-gradient"
                    : dot < step
                    ? "w-2.5 bg-[#22C55E]"
                    : "w-2.5 bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Krishiv M"
                />
                <Input
                  label="Degree / Program"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="B.E. Computer Science"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="College / University"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="Example Institute of Technology"
                />
                <Input
                  label="Current Year (1–6)"
                  type="number"
                  min={1}
                  max={6}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                />
              </div>
              <Input
                label="Career Interests (comma-separated)"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                placeholder="security, cloud, backend"
              />
              <div className="flex justify-end pt-2">
                <Button onClick={() => setStep(2)}>
                  Next: Skills &amp; Resume <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {/* Drag and Drop PDF Upload */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  dragActive
                    ? "border-[#E9B44C] bg-[#E9B44C]/10"
                    : "border-white/15 bg-white/[0.02] hover:border-white/30"
                }`}
              >
                <FileUp className="h-8 w-8 text-[#E9B44C] mx-auto mb-2" />
                <p className="text-sm font-medium text-white">
                  Drag &amp; drop your PDF resume here
                </p>
                <p className="text-xs text-[#9A9AA5] mt-1">
                  Max 5 MB. AI extracts your skills with evidence (deterministic fallback offline).
                </p>
                <label className="inline-block mt-3">
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleResumeFile(f);
                    }}
                  />
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-1.5 text-xs font-medium text-white hover:bg-white/10 cursor-pointer">
                    {uploading ? "Analyzing PDF..." : "Browse PDF"}
                  </span>
                </label>
              </div>

              {/* Manual Skill Entry + Autocomplete */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#9A9AA5] uppercase tracking-wider">
                  Add or adjust skills manually
                </p>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="relative flex-1">
                    <Input
                      label="Skill Name"
                      placeholder="Type Python, Linux, SQL..."
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSkill(newSkillName);
                        }
                      }}
                    />
                    {suggestions.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-[#14141A] border border-white/15 p-1 z-20 shadow-xl">
                        {suggestions.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => addSkill(s.name)}
                            className="w-full text-left px-3 py-1.5 text-xs text-white hover:bg-white/10 rounded-lg"
                          >
                            {s.name} <span className="text-[#9A9AA5]">({s.category})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="w-full sm:w-40">
                    <label className="block text-xs text-[#9A9AA5] mb-1.5">
                      Level: {newSkillLevel}%
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={newSkillLevel}
                      onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                      className="w-full accent-[#E9B44C]"
                    />
                  </div>
                  <Button type="button" variant="outline" onClick={() => addSkill(newSkillName)}>
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>

                {/* Current Skills List */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {skills.map((skill, idx) => (
                    <div
                      key={skill.name}
                      className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/10 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">{skill.name}</span>
                          <span className="text-[10px] rounded-full px-2 py-0.5 bg-white/10 text-[#9A9AA5]">
                            {skill.source}
                          </span>
                        </div>
                        {skill.evidence && (
                          <p className="text-[11px] text-[#9A9AA5] truncate">{skill.evidence}</p>
                        )}
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        aria-label={`${skill.name} level`}
                        value={skill.level}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setSkills((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, level: val } : item))
                          );
                        }}
                        className="w-24 sm:w-32 accent-[#E9B44C]"
                      />
                      <span className="w-10 text-right text-xs font-semibold text-[#F6D27A]">
                        {skill.level}%
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${skill.name}`}
                        onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#9A9AA5] hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={() => setStep(3)}>
                  Next: Target Role <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                {roles.map((role) => {
                  const selected = role.id === targetRoleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setTargetRoleId(role.id)}
                      className={`text-left rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                        selected
                          ? "bg-[#B3263F]/20 border-[#E9B44C] shadow-[0_0_24px_rgba(233,180,76,0.2)]"
                          : "bg-white/[0.03] border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Shield className="h-5 w-5 text-[#E9B44C]" />
                          {selected && <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />}
                        </div>
                        <h3 className="text-sm font-semibold text-white">{role.name}</h3>
                        <p className="text-xs text-[#9A9AA5]">{role.description}</p>
                      </div>
                      <div className="text-[11px] text-[#F6D27A]">
                        {role.required_count} core skills · {role.demand} demand
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={handleFinish} loading={saving}>
                  <Sparkles className="h-4 w-4" /> Generate My SkillGraph
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
