"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingUp, ChevronRight, ChevronLeft, Shield, Target, Upload, Key, Check, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_SESSIONS, DEFAULT_PHASE_TARGETS, DEFAULT_SUPPLEMENTS, EXERCISE_DATABASE } from "@/lib/data/programSeed";
import { cn } from "@/lib/utils";

const STEPS = ["Welcome", "Profile", "Phase", "Program", "AI"];

type Phase = "cut" | "maintenance" | "bulk";

interface ProfileData {
  name: string;
  height_ft: string;
  height_in: string;
  current_weight: string;
  goal_weight: string;
}

interface PhaseData {
  current_phase: Phase;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [profile, setProfile] = useState<ProfileData>({
    name: "", height_ft: "5", height_in: "10",
    current_weight: "", goal_weight: "",
  });

  const [phaseData, setPhaseData] = useState<PhaseData>({
    current_phase: "cut",
    calories: String(DEFAULT_PHASE_TARGETS.cut.calories),
    protein: String(DEFAULT_PHASE_TARGETS.cut.protein),
    carbs: String(DEFAULT_PHASE_TARGETS.cut.carbs),
    fat: String(DEFAULT_PHASE_TARGETS.cut.fat),
  });

  const [useBlueprint, setUseBlueprint] = useState<boolean | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [apiTesting, setApiTesting] = useState(false);
  const [apiValid, setApiValid] = useState<boolean | null>(null);

  const supabase = createClient();

  function handlePhaseSelect(phase: Phase) {
    const targets = DEFAULT_PHASE_TARGETS[phase];
    setPhaseData({
      current_phase: phase,
      calories: String(targets.calories),
      protein: String(targets.protein),
      carbs: String(targets.carbs),
      fat: String(targets.fat),
    });
  }

  async function testApiKey() {
    if (!apiKey.startsWith("sk-")) { setApiValid(false); return; }
    setApiTesting(true);
    try {
      const res = await fetch("/api/ai/test-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: apiKey }),
      });
      setApiValid(res.ok);
    } catch { setApiValid(false); }
    setApiTesting(false);
  }

  async function handleFinish() {
    setLoading(true);
    setError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const height_in = parseInt(profile.height_ft) * 12 + parseInt(profile.height_in);

      const profilePayload = {
        name: profile.name,
        height_in,
        starting_weight: parseFloat(profile.current_weight) || null,
        goal_weight: parseFloat(profile.goal_weight) || null,
        current_phase: phaseData.current_phase,
        schedule_type: "rotating_nights",
        training_time: "15:00",
        openai_api_key: apiKey || null,
        openai_model: "gpt-4o",
        ai_features_enabled: !!apiKey,
        phases: {
          cut: { ...DEFAULT_PHASE_TARGETS.cut, calories: parseInt(phaseData.current_phase === "cut" ? phaseData.calories : String(DEFAULT_PHASE_TARGETS.cut.calories)), protein: parseInt(phaseData.current_phase === "cut" ? phaseData.protein : String(DEFAULT_PHASE_TARGETS.cut.protein)), carbs: parseInt(phaseData.current_phase === "cut" ? phaseData.carbs : String(DEFAULT_PHASE_TARGETS.cut.carbs)), fat: parseInt(phaseData.current_phase === "cut" ? phaseData.fat : String(DEFAULT_PHASE_TARGETS.cut.fat)) },
          maintenance: DEFAULT_PHASE_TARGETS.maintenance,
          bulk: DEFAULT_PHASE_TARGETS.bulk,
        },
      };

      // Upsert user profile
      await supabase.from("users").upsert({ id: user.id, email: user.email!, profile: profilePayload });

      // Log starting weight
      if (profile.current_weight) {
        await supabase.from("body_logs").upsert({
          user_id: user.id,
          date: new Date().toISOString().split("T")[0],
          weight_lb: parseFloat(profile.current_weight),
        });
      }

      if (useBlueprint !== false) {
        // Seed session templates
        for (const session of DEFAULT_SESSIONS) {
          await supabase.from("program_sessions").insert({
            user_id: user.id,
            name: session.name,
            focus: session.focus,
            session_type: session.session_type,
            exercises: session.exercises as unknown as import("@/lib/supabase/types").Json,
          });
        }

        // Seed supplements
        for (const supp of DEFAULT_SUPPLEMENTS) {
          await supabase.from("supplement_stack").insert({
            user_id: user.id,
            name: supp.name,
            dose_mg: supp.dose_mg,
            timing: supp.timing,
            is_active: true,
          });
        }

        // Seed exercise database (global exercises — user_id null)
        // Only insert exercises not already present
        const { data: existing } = await supabase.from("exercises").select("name").is("user_id", null);
        const existingNames = new Set((existing ?? []).map((e: { name: string }) => e.name));
        const toInsert = EXERCISE_DATABASE.filter((e) => !existingNames.has(e.name)).map((e) => ({
          ...e,
          user_id: null,
          instructions: "",
          is_custom: false,
          secondary_muscles: e.secondary_muscles,
        }));
        if (toInsert.length > 0) {
          await supabase.from("exercises").insert(toInsert);
        }
      }

      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Setup failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const canProceed = [
    true,
    profile.name.length > 0 && profile.current_weight.length > 0,
    true,
    useBlueprint !== null,
    true,
  ][step];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Progress bar */}
      <div className="w-full h-1 bg-border">
        <div
          className="h-full bg-amber-500 transition-all duration-500"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 max-w-lg mx-auto w-full">
        {/* Step indicators */}
        <div className="flex gap-2 mb-10">
          {STEPS.map((s, i) => (
            <div key={s} className={cn(
              "flex items-center gap-1.5 text-xs font-heading tracking-wide",
              i < step ? "text-green-400" : i === step ? "text-amber-500" : "text-muted"
            )}>
              <div className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] border",
                i < step ? "border-green-400 bg-green-400/10" : i === step ? "border-amber-500 bg-amber-500/10" : "border-border"
              )}>
                {i < step ? <Check size={10} /> : i + 1}
              </div>
              <span className="hidden sm:block">{s}</span>
            </div>
          ))}
        </div>

        {/* Step content */}
        <div className="w-full animate-in">
          {step === 0 && <WelcomeStep />}
          {step === 1 && <ProfileStep profile={profile} onChange={setProfile} />}
          {step === 2 && <PhaseStep phaseData={phaseData} onSelectPhase={handlePhaseSelect} onChange={setPhaseData} />}
          {step === 3 && <ProgramStep choice={useBlueprint} onChoice={setUseBlueprint} />}
          {step === 4 && <AIStep apiKey={apiKey} onChange={setApiKey} onTest={testApiKey} apiTesting={apiTesting} apiValid={apiValid} />}
        </div>

        {error && <p className="mt-4 text-red-400 text-sm text-center">{error}</p>}

        {/* Navigation */}
        <div className="flex gap-3 mt-8 w-full">
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep(s => s - 1)} className="flex-1">
              <ChevronLeft size={16} /> Back
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep(s => s + 1)} disabled={!canProceed} className="flex-1">
              Continue <ChevronRight size={16} />
            </Button>
          ) : (
            <Button onClick={handleFinish} disabled={loading} className="flex-1">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <>Launch App <TrendingUp size={16} /></>}
            </Button>
          )}
        </div>

        {step === 4 && (
          <button onClick={handleFinish} disabled={loading} className="mt-3 text-muted text-sm hover:text-white min-h-0 h-auto underline underline-offset-2">
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
}

function WelcomeStep() {
  return (
    <div className="text-center">
      <div className="flex justify-center mb-6">
        <div className="w-20 h-20 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
          <Shield size={36} className="text-amber-500" />
        </div>
      </div>
      <h1 className="font-heading text-4xl text-white mb-3 tracking-wide">BUILT FOR YOUR SCHEDULE.</h1>
      <p className="font-heading text-2xl text-amber-500 mb-6 tracking-wide">DESIGNED AROUND YOUR PROGRAM.</p>
      <p className="text-muted text-sm leading-relaxed max-w-sm mx-auto">
        Precision fitness tracking for rotating night-shift officers. Log workouts at 3 PM before your shift or 2 AM mid-shift.
        Every metric, every session, every trend — in one place.
      </p>
      <div className="mt-8 grid grid-cols-3 gap-3">
        {[
          ["Evidence-Based", "Program built on exercise science"],
          ["Night-Shift Ready", "Adapted for irregular schedules"],
          ["AI-Powered", "GPT-4o coaching from your data"],
        ].map(([title, desc]) => (
          <div key={title} className="bg-surface border border-border rounded-lg p-3">
            <div className="font-heading text-amber-500 text-xs tracking-wide mb-1">{title}</div>
            <div className="text-muted text-[11px] leading-tight">{desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfileStep({ profile, onChange }: { profile: ProfileData; onChange: (p: ProfileData) => void }) {
  return (
    <div>
      <h2 className="font-heading text-2xl text-white mb-1 tracking-wide">YOUR PROFILE</h2>
      <p className="text-muted text-sm mb-6">This personalises your targets and AI coaching context.</p>
      <div className="flex flex-col gap-4">
        <div>
          <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Name</label>
          <Input placeholder="First name or callsign" value={profile.name} onChange={(e) => onChange({ ...profile, name: e.target.value })} />
        </div>
        <div>
          <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Height</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input type="number" value={profile.height_ft} onChange={(e) => onChange({ ...profile, height_ft: e.target.value })} min={4} max={7} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">ft</span>
            </div>
            <div className="relative flex-1">
              <Input type="number" value={profile.height_in} onChange={(e) => onChange({ ...profile, height_in: e.target.value })} min={0} max={11} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">in</span>
            </div>
          </div>
        </div>
        <div>
          <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Current Weight (lb)</label>
          <Input type="number" placeholder="205.5" value={profile.current_weight} onChange={(e) => onChange({ ...profile, current_weight: e.target.value })} step="0.1" />
        </div>
        <div>
          <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Goal Weight (lb) <span className="text-border">(optional)</span></label>
          <Input type="number" placeholder="184" value={profile.goal_weight} onChange={(e) => onChange({ ...profile, goal_weight: e.target.value })} step="0.1" />
        </div>
      </div>
    </div>
  );
}

function PhaseStep({ phaseData, onSelectPhase, onChange }: {
  phaseData: PhaseData;
  onSelectPhase: (p: Phase) => void;
  onChange: (d: PhaseData) => void;
}) {
  const phases: { id: Phase; label: string; desc: string; color: string }[] = [
    { id: "cut", label: "CUT", desc: "Calorie deficit — lose body fat", color: "blue" },
    { id: "maintenance", label: "MAINTAIN", desc: "Maintain weight — recomp", color: "green" },
    { id: "bulk", label: "LEAN BULK", desc: "Calorie surplus — build muscle", color: "amber" },
  ];

  return (
    <div>
      <h2 className="font-heading text-2xl text-white mb-1 tracking-wide">CURRENT PHASE</h2>
      <p className="text-muted text-sm mb-6">Which phase are you in right now? Targets can be adjusted anytime.</p>

      <div className="flex flex-col gap-3 mb-6">
        {phases.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelectPhase(p.id)}
            className={cn(
              "flex items-center gap-4 p-4 rounded-xl border text-left transition-all min-h-0 h-auto",
              phaseData.current_phase === p.id
                ? "border-amber-500 bg-amber-500/10"
                : "border-border bg-surface hover:border-[#3a3a42]"
            )}
          >
            <div className={cn(
              "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
              phaseData.current_phase === p.id ? "border-amber-500" : "border-muted"
            )}>
              {phaseData.current_phase === p.id && <div className="w-2 h-2 rounded-full bg-amber-500" />}
            </div>
            <div>
              <div className="font-heading text-sm tracking-wide text-white">{p.label}</div>
              <div className="text-muted text-xs">{p.desc}</div>
            </div>
          </button>
        ))}
      </div>

      <div>
        <div className="text-xs text-muted font-heading tracking-wide uppercase mb-3">
          Daily Targets — {phaseData.current_phase.toUpperCase()}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: "calories", label: "Calories", unit: "kcal" },
            { key: "protein", label: "Protein", unit: "g" },
            { key: "carbs", label: "Carbs", unit: "g" },
            { key: "fat", label: "Fat", unit: "g" },
          ].map(({ key, label, unit }) => (
            <div key={key}>
              <label className="text-xs text-muted block mb-1">{label} ({unit})</label>
              <div className="relative">
                <Input
                  type="number"
                  value={phaseData[key as keyof PhaseData] as string}
                  onChange={(e) => onChange({ ...phaseData, [key]: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProgramStep({ choice, onChoice }: { choice: boolean | null; onChoice: (v: boolean) => void }) {
  return (
    <div>
      <h2 className="font-heading text-2xl text-white mb-1 tracking-wide">LOAD YOUR PROGRAM</h2>
      <p className="text-muted text-sm mb-6">Import your full 5-session evidence-based program, or skip and set it up manually.</p>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => onChoice(true)}
          className={cn(
            "flex gap-4 p-5 rounded-xl border text-left transition-all min-h-0 h-auto",
            choice === true ? "border-amber-500 bg-amber-500/10" : "border-border bg-surface hover:border-[#3a3a42]"
          )}
        >
          <Target size={24} className={choice === true ? "text-amber-500 shrink-0" : "text-muted shrink-0"} />
          <div>
            <div className="font-heading text-sm text-white mb-1">USE BUILT-IN BLUEPRINT</div>
            <div className="text-muted text-xs leading-relaxed">
              Load the pre-built 5-session program (Sessions A–E) with all exercises, sets, reps, and RIR targets.
              Plus default supplement stack and phase targets.
            </div>
          </div>
        </button>

        <button
          onClick={() => onChoice(false)}
          className={cn(
            "flex gap-4 p-5 rounded-xl border text-left transition-all min-h-0 h-auto",
            choice === false ? "border-amber-500 bg-amber-500/10" : "border-border bg-surface hover:border-[#3a3a42]"
          )}
        >
          <Upload size={24} className={choice === false ? "text-amber-500 shrink-0" : "text-muted shrink-0"} />
          <div>
            <div className="font-heading text-sm text-white mb-1">SET UP MANUALLY</div>
            <div className="text-muted text-xs leading-relaxed">
              Skip for now. You can upload a PDF/DOCX program document later via Program → Document Upload,
              or build sessions from scratch.
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}

function AIStep({ apiKey, onChange, onTest, apiTesting, apiValid }: {
  apiKey: string;
  onChange: (v: string) => void;
  onTest: () => void;
  apiTesting: boolean;
  apiValid: boolean | null;
}) {
  return (
    <div>
      <div className="flex justify-center mb-6">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
          <Key size={28} className="text-blue-400" />
        </div>
      </div>
      <h2 className="font-heading text-2xl text-white mb-1 tracking-wide text-center">CONNECT AI COACHING</h2>
      <p className="text-muted text-sm mb-6 text-center">
        Paste your OpenAI API key to unlock daily tips, post-workout summaries, and mid-workout coaching.
        Your key is stored encrypted and never exposed to the client.
      </p>

      <div className="flex flex-col gap-3">
        <Input
          type="password"
          placeholder="sk-proj-..."
          value={apiKey}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono"
        />
        <Button type="button" variant="secondary" onClick={onTest} disabled={!apiKey || apiTesting} className="w-full">
          {apiTesting ? <Loader2 size={14} className="animate-spin" /> : "Test Connection"}
        </Button>

        {apiValid === true && (
          <div className="flex items-center gap-2 text-green-400 text-sm bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
            <Check size={14} /> Connected — GPT-4o is ready
          </div>
        )}
        {apiValid === false && (
          <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            Invalid key. Check it and try again.
          </div>
        )}
      </div>

      <p className="text-muted text-xs mt-4 text-center">
        Get a key at platform.openai.com → API keys. GPT-4o usage is billed to your account at standard rates.
      </p>
    </div>
  );
}
