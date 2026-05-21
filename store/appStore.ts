"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserProfile } from "@/lib/supabase/types";

interface AppState {
  userId: string | null;
  profile: UserProfile | null;
  isOnboarded: boolean;

  setUser: (userId: string) => void;
  setProfile: (profile: UserProfile) => void;
  setOnboarded: (v: boolean) => void;
  getCurrentPhaseTargets: () => { calories: number; protein: number; carbs: number; fat: number } | null;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      userId: null,
      profile: null,
      isOnboarded: false,

      setUser: (userId) => set({ userId }),
      setProfile: (profile) => set({ profile }),
      setOnboarded: (v) => set({ isOnboarded: v }),

      getCurrentPhaseTargets: () => {
        const profile = get().profile;
        if (!profile?.current_phase || !profile?.phases) return null;
        const phase = profile.current_phase;
        return profile.phases[phase === "bulk" ? "bulk" : phase === "maintenance" ? "maintenance" : "cut"] ?? null;
      },
    }),
    { name: "nsa-app-store" }
  )
);
