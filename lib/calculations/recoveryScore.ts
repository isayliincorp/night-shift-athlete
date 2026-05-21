export type TrainingReadiness = "full" | "autoregulate" | "deload" | "rest";

export interface RecoveryInput {
  sleep_hours?: number | null;
  sleep_quality?: number | null;
  fatigue?: number | null;
  mood?: number | null;
}

export function computeRecoveryScore(input: RecoveryInput): number {
  const { sleep_hours = 7, sleep_quality = 3, fatigue = 3, mood = 3 } = input;

  const sleepHrsScore = Math.min(100, ((sleep_hours ?? 7) / 9) * 100);
  const sleepQualScore = ((sleep_quality ?? 3) / 5) * 100;
  const fatigueScore = (1 - ((fatigue ?? 3) - 1) / 4) * 100;
  const moodScore = ((mood ?? 3) / 5) * 100;

  const score = sleepHrsScore * 0.25 + sleepQualScore * 0.3 + fatigueScore * 0.3 + moodScore * 0.15;
  return Math.round(Math.min(100, Math.max(0, score)));
}

export function getTrainingReadiness(score: number): TrainingReadiness {
  if (score < 40) return "rest";
  if (score < 60) return "autoregulate";
  if (score < 75) return "deload";
  return "full";
}

export function getReadinessLabel(readiness: TrainingReadiness): string {
  const labels: Record<TrainingReadiness, string> = {
    full: "Full Session",
    autoregulate: "Autoregulate Down",
    deload: "Deload Sets",
    rest: "Rest Day Recommended",
  };
  return labels[readiness];
}

export function getReadinessColor(readiness: TrainingReadiness): string {
  const colors: Record<TrainingReadiness, string> = {
    full: "#22c55e",
    autoregulate: "#f59e0b",
    deload: "#f97316",
    rest: "#ef4444",
  };
  return colors[readiness];
}

// Caffeine half-life calculation (5.5h half-life)
export function getCaffeineWindow(plannedSleepTime: Date): Date {
  const cutoff = new Date(plannedSleepTime);
  cutoff.setHours(cutoff.getHours() - Math.ceil(5.5 * 1.5)); // ~2 half-lives before sleep
  return cutoff;
}
