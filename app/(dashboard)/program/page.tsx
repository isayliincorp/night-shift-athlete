"use client";

import { useEffect, useState, useCallback } from "react";
import { FileText, Upload, ChevronDown, ChevronUp, Loader2, Trash2, ArrowUpCircle, MinusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ProgramSession, Document as ProgramDocument } from "@/lib/supabase/types";
import type { SessionExercise } from "@/lib/supabase/types";

interface ExerciseProgress {
  lastWeight: number;
  sets: Array<{ reps: number; rir: number }>;
  readyToProgress: boolean;
  inRange: boolean;
}

export default function ProgramPage() {
  const supabase = createClient();
  const [sessions, setSessions] = useState<ProgramSession[]>([]);
  const [documents, setDocuments] = useState<ProgramDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [sessionView, setSessionView] = useState<Record<string, "plan" | "progress">>({});
  const [progressData, setProgressData] = useState<Record<string, ExerciseProgress>>({});
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<Record<string, string>>({});
  const [userId, setUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const [sessionsRes, docsRes] = await Promise.all([
      supabase.from("program_sessions").select("*").eq("user_id", user.id).order("session_type"),
      supabase.from("documents").select("*").eq("user_id", user.id).order("upload_date", { ascending: false }),
    ]);

    setSessions(sessionsRes.data ?? []);
    setDocuments(docsRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function loadSessionProgress(session: ProgramSession) {
    if (!userId) return;
    const exercises = session.exercises as unknown as SessionExercise[];
    const names = exercises.map(e => e.exercise_name);

    // Get last workout_sets for each exercise name
    const { data: setsData } = await supabase
      .from("workout_sets")
      .select("exercise_name, weight_lb, reps, rir, workout_id")
      .eq("user_id", userId)
      .in("exercise_name", names)
      .eq("completed", true)
      .order("created_at", { ascending: false });

    if (!setsData) return;

    // Group by exercise: keep only the most recent workout's sets per exercise
    const byExercise: Record<string, typeof setsData> = {};
    for (const s of setsData) {
      if (!byExercise[s.exercise_name]) byExercise[s.exercise_name] = [];
      byExercise[s.exercise_name].push(s);
    }

    const progress: Record<string, ExerciseProgress> = {};
    for (const ex of exercises) {
      const raw = byExercise[ex.exercise_name] ?? [];
      if (!raw.length) continue;

      // Most recent workout_id for this exercise
      const latestWorkoutId = raw[0].workout_id;
      const lastSets = raw.filter(s => s.workout_id === latestWorkoutId);
      const lastWeight = Math.max(...lastSets.map(s => s.weight_lb));

      const setResults = lastSets.map(s => ({ reps: s.reps, rir: s.rir }));

      // Double progression: ready when all sets hit top of range AND rir <= target
      const allHitTop = setResults.length >= ex.sets &&
        setResults.every(s => s.reps >= ex.rep_range_high && s.rir <= ex.rir_target);

      const anyInRange = setResults.some(s =>
        s.reps >= ex.rep_range_low && s.reps <= ex.rep_range_high
      );

      progress[ex.exercise_name] = {
        lastWeight,
        sets: setResults,
        readyToProgress: allHitTop,
        inRange: anyInRange && !allHitTop,
      };
    }
    setProgressData(prev => ({ ...prev, ...progress }));
  }

  async function handleFileUpload(file: File) {
    if (!userId) return;
    setUploading(true);

    try {
      // Extract text client-side
      let text = "";
      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        // For PDF: read as text (basic extraction)
        text = await readFileAsText(file);
      } else if (file.name.endsWith(".docx")) {
        // For DOCX: attempt text extraction
        text = await readDocxText(file);
      } else {
        text = await readFileAsText(file);
      }

      // Create document record
      const { data: doc } = await supabase
        .from("documents")
        .insert({
          user_id: userId,
          filename: file.name,
          file_url: "",
          extracted_text: text.substring(0, 50000),
          is_active: false,
        })
        .select()
        .single();

      if (doc) {
        setDocuments(prev => [doc, ...prev]);

        // Auto-run AI extraction
        setExtracting(doc.id);
        const res = await fetch("/api/ai/document-extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, document_id: doc.id }),
        });

        if (res.ok) {
          const { data: extracted } = await res.json();
          await supabase.from("documents").update({ processed_json: extracted }).eq("id", doc.id);
          setDocuments(prev => prev.map(d => d.id === doc.id ? { ...d, processed_json: extracted } : d));
        }
        setExtracting(null);
      }
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
    }
  }

  async function importFromDocument(docId: string) {
    const doc = documents.find(d => d.id === docId);
    if (!doc?.processed_json || !userId) return;

    const data = doc.processed_json as {
      sessions?: SessionExercise[];
      nutrition_targets?: Record<string, { calories: number; protein: number; carbs: number; fat: number }>;
      supplements?: Array<{ name: string; dose_mg: number; timing: string }>;
    };
    setImportStatus(prev => ({ ...prev, [docId]: "Importing..." }));

    try {
      // Import sessions
      if (data.sessions && Array.isArray(data.sessions)) {
        for (const session of data.sessions as unknown as Array<{
          name: string; focus?: string; session_type: string; exercises: SessionExercise[];
        }>) {
          await supabase.from("program_sessions").insert({
            user_id: userId,
            name: session.name,
            focus: session.focus ?? "",
            session_type: session.session_type,
            exercises: session.exercises as unknown as import("@/lib/supabase/types").Json,
          });
        }
      }

      setImportStatus(prev => ({ ...prev, [docId]: "Imported!" }));
      await load();
    } catch {
      setImportStatus(prev => ({ ...prev, [docId]: "Import failed" }));
    }
  }

  async function toggleDocumentActive(docId: string, current: boolean) {
    await supabase.from("documents").update({ is_active: !current }).eq("id", docId);
    setDocuments(prev => prev.map(d => d.id === docId ? { ...d, is_active: !current } : d));
  }

  async function deleteSession(id: string) {
    await supabase.from("program_sessions").delete().eq("id", id);
    setSessions(prev => prev.filter(s => s.id !== id));
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 size={24} className="animate-spin text-muted" /></div>;

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <FileText size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">PROGRAM</h1>
      </div>

      {/* Session Templates */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="font-heading text-sm text-muted tracking-wide uppercase">Session Templates</span>
          <span className="text-muted text-xs">{sessions.length} sessions</span>
        </div>

        {sessions.length === 0 ? (
          <Card className="py-8 text-center">
            <CardContent>
              <p className="text-muted text-sm">No sessions yet. Upload a program document or complete onboarding with the built-in blueprint.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map(session => {
              const exercises = session.exercises as unknown as SessionExercise[];
              const isOpen = expandedSession === session.id;
              const view = sessionView[session.id] ?? "plan";
              const readyCount = exercises.filter(e => progressData[e.exercise_name]?.readyToProgress).length;
              return (
                <Card key={session.id}>
                  <button
                    onClick={() => {
                      const opening = !isOpen;
                      setExpandedSession(isOpen ? null : session.id);
                      if (opening) loadSessionProgress(session);
                    }}
                    className="w-full flex items-center justify-between p-4 text-left min-h-0 h-auto"
                  >
                    <div>
                      <div className="font-heading text-base text-white tracking-wide">{session.name}</div>
                      <div className="text-muted text-sm">{session.focus}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-muted text-xs">{exercises.length} exercises</span>
                        {readyCount > 0 && (
                          <span className="text-xs font-heading text-amber-500 flex items-center gap-0.5">
                            <ArrowUpCircle size={11} /> {readyCount} READY TO PROGRESS
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isOpen ? <ChevronUp size={16} className="text-muted" /> : <ChevronDown size={16} className="text-muted" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-border">
                      {/* View toggle */}
                      <div className="flex gap-1 p-3 pb-0">
                        {(["plan", "progress"] as const).map(v => (
                          <button
                            key={v}
                            onClick={() => { setSessionView(prev => ({ ...prev, [session.id]: v })); if (v === "progress") loadSessionProgress(session); }}
                            className={cn(
                              "flex-1 h-8 rounded-lg text-xs font-heading tracking-wide min-h-0 transition-all",
                              view === v ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "text-muted hover:text-white"
                            )}
                          >
                            {v === "plan" ? "PLAN" : "PROGRESSION"}
                          </button>
                        ))}
                      </div>

                      <div className="px-4 pb-4">
                        {view === "plan" ? (
                          <div className="flex flex-col gap-2 mt-3">
                            {exercises.map((ex, i) => (
                              <div key={i} className="flex items-start justify-between py-2 border-b border-border last:border-0">
                                <div>
                                  <div className="text-white text-sm">{ex.exercise_name}</div>
                                  <div className="text-muted text-xs">
                                    {ex.sets} × {ex.rep_range_low}–{ex.rep_range_high} @ RIR {ex.rir_target}
                                    {ex.rest_secs && <span className="ml-2">{ex.rest_secs}s rest</span>}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2 mt-3">
                            {exercises.map((ex, i) => {
                              const prog = progressData[ex.exercise_name];
                              return (
                                <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                                  <div className="flex-1 min-w-0 mr-3">
                                    <div className="text-white text-sm truncate">{ex.exercise_name}</div>
                                    <div className="text-muted text-xs">
                                      Target: {ex.sets}×{ex.rep_range_low}–{ex.rep_range_high} @RIR{ex.rir_target}
                                    </div>
                                    {prog && (
                                      <div className="text-muted text-xs mt-0.5">
                                        Last: {prog.lastWeight}lb · {prog.sets.map(s => s.reps).join("/")} reps
                                      </div>
                                    )}
                                  </div>
                                  {!prog ? (
                                    <span className="text-muted text-xs font-heading shrink-0">NEW</span>
                                  ) : prog.readyToProgress ? (
                                    <span className="flex items-center gap-1 text-amber-500 text-xs font-heading shrink-0">
                                      <ArrowUpCircle size={13} /> INCREASE
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1 text-muted text-xs font-heading shrink-0">
                                      <MinusCircle size={13} /> IN RANGE
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <button
                          onClick={() => deleteSession(session.id)}
                          className="flex items-center gap-1.5 text-red-400 text-xs mt-3 hover:text-red-300 min-h-0 h-auto"
                        >
                          <Trash2 size={12} /> Delete session
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Document Upload */}
      <div>
        <div className="font-heading text-sm text-muted tracking-wide uppercase mb-3">Document Upload</div>

        {/* Drop zone */}
        <label className={`flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed rounded-xl cursor-pointer transition-all mb-4 ${uploading ? "border-amber-500/50 bg-amber-500/5" : "border-border hover:border-[#3a3a42] hover:bg-surface"}`}>
          {uploading ? (
            <>
              <Loader2 size={24} className="animate-spin text-amber-500" />
              <span className="text-amber-500 text-sm">Processing document...</span>
            </>
          ) : (
            <>
              <Upload size={24} className="text-muted" />
              <div className="text-center">
                <div className="text-white text-sm mb-1">Drop your program file here</div>
                <div className="text-muted text-xs">PDF, DOCX, TXT, MD — max 20MB</div>
              </div>
            </>
          )}
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }}
            disabled={uploading}
          />
        </label>

        {/* Document library */}
        {documents.length > 0 && (
          <div className="flex flex-col gap-3">
            {documents.map(doc => {
              const hasExtracted = !!doc.processed_json;
              const extracted = doc.processed_json as {
                sessions?: unknown[];
                nutrition_targets?: Record<string, unknown>;
                supplements?: unknown[];
                notes?: string[];
              } | null;
              const isExtracting = extracting === doc.id;
              return (
                <Card key={doc.id}>
                  <CardContent className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-medium truncate">{doc.filename}</div>
                        <div className="text-muted text-xs mt-0.5">
                          {doc.upload_date.split("T")[0]}
                          {doc.extracted_text && ` · ${Math.round(doc.extracted_text.length / 1000)}k chars extracted`}
                        </div>
                        {isExtracting && <div className="text-amber-500 text-xs mt-1 flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> AI extracting...</div>}
                        {hasExtracted && extracted && !isExtracting && (
                          <div className="text-green-400 text-xs mt-1">
                            Found: {extracted.sessions?.length ?? 0} sessions, {extracted.supplements?.length ?? 0} supplements
                          </div>
                        )}
                        {importStatus[doc.id] && <div className="text-blue-400 text-xs mt-1">{importStatus[doc.id]}</div>}
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <button
                          onClick={() => toggleDocumentActive(doc.id, doc.is_active)}
                          className={`text-xs px-2 py-1 rounded border min-h-0 h-auto transition-colors ${doc.is_active ? "border-blue-500/50 text-blue-400 bg-blue-500/10" : "border-border text-muted hover:border-[#3a3a42]"}`}
                        >
                          {doc.is_active ? "Active" : "Activate"}
                        </button>
                        {hasExtracted && (
                          <button
                            onClick={() => importFromDocument(doc.id)}
                            className="text-xs px-2 py-1 rounded border border-amber-500/50 text-amber-500 bg-amber-500/10 min-h-0 h-auto hover:bg-amber-500/20"
                          >
                            Import
                          </button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

async function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string ?? "");
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

async function readDocxText(file: File): Promise<string> {
  try {
    const mammoth = await import("mammoth");
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  } catch {
    // Fallback to plain text read
    return readFileAsText(file);
  }
}
