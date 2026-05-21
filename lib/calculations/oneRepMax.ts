// Epley formula: weight × (1 + reps/30)
export function epley1RM(weight: number, reps: number): number {
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

export function estimateWeightForReps(oneRM: number, targetReps: number): number {
  return Math.round((oneRM / (1 + targetReps / 30)) / 2.5) * 2.5;
}
