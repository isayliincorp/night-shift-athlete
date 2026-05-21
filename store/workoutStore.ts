"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ActiveExercise, ActiveSet } from "@/lib/supabase/types";

interface WorkoutState {
  isActive: boolean;
  workoutId: string | null;
  sessionType: string;
  sessionName: string;
  startedAt: string | null;
  exercises: ActiveExercise[];
  notes: string;
  totalVolume: number;
  restTimerSecs: number;
  restTimerActive: boolean;
  restTimerDefault: number;

  startWorkout: (params: { sessionType: string; sessionName: string; exercises: ActiveExercise[]; workoutId: string }) => void;
  finishWorkout: () => void;
  updateSet: (exerciseIdx: number, setIdx: number, data: Partial<ActiveSet>) => void;
  completeSet: (exerciseIdx: number, setIdx: number) => void;
  addSet: (exerciseIdx: number) => void;
  addExercise: (exercise: ActiveExercise) => void;
  updateNotes: (notes: string) => void;
  updateExerciseNotes: (exerciseIdx: number, notes: string) => void;
  startRestTimer: (secs?: number) => void;
  stopRestTimer: () => void;
  recalcVolume: () => void;
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      isActive: false,
      workoutId: null,
      sessionType: "",
      sessionName: "",
      startedAt: null,
      exercises: [],
      notes: "",
      totalVolume: 0,
      restTimerSecs: 120,
      restTimerActive: false,
      restTimerDefault: 120,

      startWorkout: ({ sessionType, sessionName, exercises, workoutId }) =>
        set({
          isActive: true,
          workoutId,
          sessionType,
          sessionName,
          exercises,
          startedAt: new Date().toISOString(),
          notes: "",
          totalVolume: 0,
          restTimerActive: false,
        }),

      finishWorkout: () =>
        set({
          isActive: false,
          workoutId: null,
          sessionType: "",
          sessionName: "",
          startedAt: null,
          exercises: [],
          notes: "",
          totalVolume: 0,
          restTimerActive: false,
        }),

      updateSet: (exerciseIdx, setIdx, data) =>
        set((state) => {
          const exercises = [...state.exercises];
          const sets = [...exercises[exerciseIdx].sets];
          sets[setIdx] = { ...sets[setIdx], ...data };
          exercises[exerciseIdx] = { ...exercises[exerciseIdx], sets };
          return { exercises };
        }),

      completeSet: (exerciseIdx, setIdx) => {
        const { updateSet, recalcVolume } = get();
        updateSet(exerciseIdx, setIdx, { completed: true });
        recalcVolume();
      },

      addSet: (exerciseIdx) =>
        set((state) => {
          const exercises = [...state.exercises];
          const ex = exercises[exerciseIdx];
          const lastSet = ex.sets[ex.sets.length - 1];
          const newSet: ActiveSet = {
            set_number: ex.sets.length + 1,
            weight_lb: lastSet?.weight_lb ?? 0,
            reps: lastSet?.reps ?? ex.rep_range_low,
            rir: ex.rir_target,
            completed: false,
          };
          exercises[exerciseIdx] = { ...ex, sets: [...ex.sets, newSet] };
          return { exercises };
        }),

      addExercise: (exercise) =>
        set((state) => ({ exercises: [...state.exercises, exercise] })),

      updateNotes: (notes) => set({ notes }),

      updateExerciseNotes: (exerciseIdx, notes) =>
        set((state) => {
          const exercises = [...state.exercises];
          exercises[exerciseIdx] = { ...exercises[exerciseIdx], notes };
          return { exercises };
        }),

      startRestTimer: (secs) =>
        set((state) => ({
          restTimerSecs: secs ?? state.restTimerDefault,
          restTimerActive: true,
        })),

      stopRestTimer: () => set({ restTimerActive: false }),

      recalcVolume: () =>
        set((state) => {
          const vol = state.exercises.reduce((sum, ex) =>
            sum + ex.sets.filter((s) => s.completed).reduce((s2, s) => s2 + s.weight_lb * s.reps, 0), 0);
          return { totalVolume: vol };
        }),
    }),
    { name: "nsa-active-workout" }
  )
);
