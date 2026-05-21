"use client";

import { cn } from "@/lib/utils";

const MUSCLE_COLORS = {
  active: "#f59e0b",
  inactive: "#2a2a30",
};

interface MuscleMapProps {
  worked: string[];
  className?: string;
}

// Simplified muscle group SVG paths (front + back view)
export function MuscleMap({ worked, className }: MuscleMapProps) {
  const has = (m: string) => worked.some(w => w.toLowerCase().includes(m.toLowerCase()));

  return (
    <div className={cn("flex gap-4 justify-center", className)}>
      {/* Front */}
      <svg viewBox="0 0 80 160" width="70" height="140" className="shrink-0">
        {/* Head */}
        <ellipse cx="40" cy="12" rx="10" ry="12" fill="#1a1a1e" stroke="#3a3a42" strokeWidth="1" />
        {/* Neck */}
        <rect x="36" y="22" width="8" height="8" rx="2" fill="#1a1a1e" stroke="#3a3a42" strokeWidth="1" />
        {/* Chest */}
        <path d="M24 32 Q25 28 40 30 Q55 28 56 32 L56 50 Q52 55 40 54 Q28 55 24 50 Z"
          fill={has("chest") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left shoulder / front delt */}
        <ellipse cx="19" cy="38" rx="7" ry="9" fill={has("front_delt") || has("side_delt") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right shoulder */}
        <ellipse cx="61" cy="38" rx="7" ry="9" fill={has("front_delt") || has("side_delt") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left bicep */}
        <path d="M13 46 Q10 50 11 62 Q14 66 17 64 Q18 52 16 47 Z"
          fill={has("biceps") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right bicep */}
        <path d="M67 46 Q70 50 69 62 Q66 66 63 64 Q62 52 64 47 Z"
          fill={has("biceps") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Abs */}
        <path d="M30 54 L50 54 L50 80 L30 80 Z" rx="2"
          fill={has("abs") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        <line x1="40" y1="54" x2="40" y2="80" stroke="#3a3a42" strokeWidth="0.5" />
        <line x1="30" y1="62" x2="50" y2="62" stroke="#3a3a42" strokeWidth="0.5" />
        <line x1="30" y1="71" x2="50" y2="71" stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left forearm */}
        <path d="M11 62 Q9 72 11 80 Q14 82 16 80 Q17 72 17 64 Z"
          fill={has("forearms") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right forearm */}
        <path d="M69 62 Q71 72 69 80 Q66 82 64 80 Q63 72 63 64 Z"
          fill={has("forearms") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left quad */}
        <path d="M24 80 Q22 82 22 108 Q26 114 33 112 Q36 108 34 80 Z"
          fill={has("quads") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right quad */}
        <path d="M46 80 Q44 108 47 112 Q54 114 58 108 Q58 82 56 80 Z"
          fill={has("quads") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left calf */}
        <path d="M22 112 Q20 124 22 136 Q26 140 30 136 Q32 124 33 112 Z"
          fill={has("calves") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right calf */}
        <path d="M58 112 Q59 124 58 136 Q54 140 50 136 Q48 124 47 112 Z"
          fill={has("calves") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        <text x="40" y="154" textAnchor="middle" fontSize="6" fill="#888">FRONT</text>
      </svg>

      {/* Back */}
      <svg viewBox="0 0 80 160" width="70" height="140" className="shrink-0">
        {/* Head */}
        <ellipse cx="40" cy="12" rx="10" ry="12" fill="#1a1a1e" stroke="#3a3a42" strokeWidth="1" />
        {/* Traps */}
        <path d="M24 28 Q30 24 40 26 Q50 24 56 28 L54 38 Q48 35 40 36 Q32 35 26 38 Z"
          fill={has("traps") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left rear delt */}
        <ellipse cx="19" cy="38" rx="7" ry="9" fill={has("rear_delt") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right rear delt */}
        <ellipse cx="61" cy="38" rx="7" ry="9" fill={has("rear_delt") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Lats */}
        <path d="M24 36 Q20 50 22 62 Q28 68 36 66 L34 50 Z"
          fill={has("lats") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        <path d="M56 36 Q60 50 58 62 Q52 68 44 66 L46 50 Z"
          fill={has("lats") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Mid back / rhomboids */}
        <path d="M30 38 L50 38 L48 60 L32 60 Z"
          fill={has("mid_back") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Lower back */}
        <path d="M30 60 L50 60 L48 78 L32 78 Z"
          fill={has("lower_back") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Glutes */}
        <path d="M24 78 Q22 84 26 90 Q32 96 40 94 Q48 96 54 90 Q58 84 56 78 Z"
          fill={has("glutes") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left hamstring */}
        <path d="M24 90 Q22 100 24 114 Q28 118 34 116 Q36 100 36 90 Z"
          fill={has("hamstrings") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right hamstring */}
        <path d="M56 90 Q58 100 56 114 Q52 118 46 116 Q44 100 44 90 Z"
          fill={has("hamstrings") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Left calf */}
        <path d="M24 114 Q22 126 24 136 Q28 140 32 136 Q34 126 34 116 Z"
          fill={has("calves") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        {/* Right calf */}
        <path d="M56 114 Q58 126 56 136 Q52 140 48 136 Q46 126 46 116 Z"
          fill={has("calves") ? MUSCLE_COLORS.active : MUSCLE_COLORS.inactive} stroke="#3a3a42" strokeWidth="0.5" />
        <text x="40" y="154" textAnchor="middle" fontSize="6" fill="#888">BACK</text>
      </svg>
    </div>
  );
}
