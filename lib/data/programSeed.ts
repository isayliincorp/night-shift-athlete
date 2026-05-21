import type { SessionExercise } from "@/lib/supabase/types";

export interface SessionTemplate {
  name: string;
  focus: string;
  session_type: string;
  exercises: SessionExercise[];
}

export const DEFAULT_SESSIONS: SessionTemplate[] = [
  {
    name: "Session A",
    focus: "Chest + Back (Heavy)",
    session_type: "A",
    exercises: [
      { exercise_name: "Flat Barbell Bench Press", sets: 4, rep_range_low: 4, rep_range_high: 6, rir_target: 2, rest_secs: 210 },
      { exercise_name: "Weighted Pull-Up", sets: 4, rep_range_low: 4, rep_range_high: 6, rir_target: 2, rest_secs: 210 },
      { exercise_name: "Incline Dumbbell Press", sets: 3, rep_range_low: 8, rep_range_high: 10, rir_target: 2, rest_secs: 150 },
      { exercise_name: "Cable Row (Neutral Grip)", sets: 3, rep_range_low: 8, rep_range_high: 10, rir_target: 2, rest_secs: 150 },
      { exercise_name: "Cable Lateral Raise", sets: 3, rep_range_low: 15, rep_range_high: 20, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Tricep Rope Pushdown", sets: 3, rep_range_low: 12, rep_range_high: 15, rir_target: 1, rest_secs: 90 },
      { exercise_name: "EZ-Bar Curl", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 1, rest_secs: 90 },
    ],
  },
  {
    name: "Session B",
    focus: "Legs (Quad Focus)",
    session_type: "B",
    exercises: [
      { exercise_name: "Barbell Back Squat", sets: 4, rep_range_low: 4, rep_range_high: 6, rir_target: 2, rest_secs: 210 },
      { exercise_name: "Romanian Deadlift", sets: 3, rep_range_low: 8, rep_range_high: 10, rir_target: 2, rest_secs: 180 },
      { exercise_name: "Leg Press", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 2, rest_secs: 150 },
      { exercise_name: "Leg Curl (Machine)", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 2, rest_secs: 120 },
      { exercise_name: "Leg Extension (Machine)", sets: 3, rep_range_low: 12, rep_range_high: 15, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Standing Calf Raise", sets: 4, rep_range_low: 12, rep_range_high: 15, rir_target: 1, rest_secs: 75 },
    ],
  },
  {
    name: "Session C",
    focus: "Shoulders + Arms",
    session_type: "C",
    exercises: [
      { exercise_name: "Seated Dumbbell Overhead Press", sets: 4, rep_range_low: 6, rep_range_high: 8, rir_target: 2, rest_secs: 180 },
      { exercise_name: "Cable Lateral Raise", sets: 4, rep_range_low: 12, rep_range_high: 15, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Rear Delt Fly (Machine)", sets: 3, rep_range_low: 15, rep_range_high: 20, rir_target: 1, rest_secs: 90 },
      { exercise_name: "EZ-Bar Preacher Curl", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Incline Dumbbell Curl", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Overhead Tricep Extension (EZ-Bar)", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Tricep Dip (Weighted)", sets: 3, rep_range_low: 8, rep_range_high: 10, rir_target: 2, rest_secs: 120 },
    ],
  },
  {
    name: "Session D",
    focus: "Back + Chest (Volume)",
    session_type: "D",
    exercises: [
      { exercise_name: "Barbell Row (Overhand)", sets: 4, rep_range_low: 6, rep_range_high: 8, rir_target: 2, rest_secs: 180 },
      { exercise_name: "Incline Barbell Press", sets: 4, rep_range_low: 6, rep_range_high: 8, rir_target: 2, rest_secs: 180 },
      { exercise_name: "Chest-Supported Row (Dumbbell)", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 2, rest_secs: 120 },
      { exercise_name: "Cable Fly (Low Pulley)", sets: 3, rep_range_low: 12, rep_range_high: 15, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Lat Pulldown (Wide Grip)", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 2, rest_secs: 120 },
      { exercise_name: "Face Pull", sets: 3, rep_range_low: 15, rep_range_high: 20, rir_target: 1, rest_secs: 75 },
      { exercise_name: "Cable Lateral Raise", sets: 3, rep_range_low: 15, rep_range_high: 20, rir_target: 1, rest_secs: 75 },
    ],
  },
  {
    name: "Session E",
    focus: "Legs (Posterior Focus)",
    session_type: "E",
    exercises: [
      { exercise_name: "Conventional Deadlift", sets: 4, rep_range_low: 4, rep_range_high: 6, rir_target: 2, rest_secs: 240 },
      { exercise_name: "Hack Squat (Machine)", sets: 3, rep_range_low: 8, rep_range_high: 10, rir_target: 2, rest_secs: 150 },
      { exercise_name: "Bulgarian Split Squat", sets: 3, rep_range_low: 8, rep_range_high: 10, rir_target: 2, rest_secs: 150 },
      { exercise_name: "Leg Curl (Machine)", sets: 4, rep_range_low: 10, rep_range_high: 12, rir_target: 1, rest_secs: 90 },
      { exercise_name: "Hip Thrust (Barbell)", sets: 3, rep_range_low: 10, rep_range_high: 12, rir_target: 2, rest_secs: 120 },
      { exercise_name: "Seated Calf Raise", sets: 4, rep_range_low: 15, rep_range_high: 20, rir_target: 1, rest_secs: 75 },
    ],
  },
];

export const DEFAULT_PHASE_TARGETS = {
  cut:         { calories: 2350, protein: 200, carbs: 240, fat: 65 },
  maintenance: { calories: 2700, protein: 190, carbs: 290, fat: 72 },
  bulk:        { calories: 2900, protein: 190, carbs: 330, fat: 78 },
};

export const DEFAULT_SUPPLEMENTS = [
  { name: "Creatine Monohydrate", dose_mg: 5000, timing: "with_meals" },
  { name: "Whey Protein", dose_mg: null, timing: "post_workout" },
  { name: "Caffeine", dose_mg: 200, timing: "pre_workout" },
  { name: "Vitamin D3", dose_mg: 2000, timing: "with_meals" },
  { name: "Fish Oil", dose_mg: 2000, timing: "with_meals" },
  { name: "Magnesium Glycinate", dose_mg: 300, timing: "before_bed" },
];

// 80+ exercises pre-seeded
export const EXERCISE_DATABASE = [
  // Chest
  { name: "Flat Barbell Bench Press", primary_muscle: "chest", secondary_muscles: ["triceps", "front_delt"], equipment: "barbell" },
  { name: "Incline Barbell Press", primary_muscle: "chest", secondary_muscles: ["triceps", "front_delt"], equipment: "barbell" },
  { name: "Incline Dumbbell Press", primary_muscle: "chest", secondary_muscles: ["triceps", "front_delt"], equipment: "dumbbell" },
  { name: "Flat Dumbbell Press", primary_muscle: "chest", secondary_muscles: ["triceps", "front_delt"], equipment: "dumbbell" },
  { name: "Cable Fly (Low Pulley)", primary_muscle: "chest", secondary_muscles: [], equipment: "cable" },
  { name: "Cable Fly (High Pulley)", primary_muscle: "chest", secondary_muscles: [], equipment: "cable" },
  { name: "Dumbbell Fly", primary_muscle: "chest", secondary_muscles: [], equipment: "dumbbell" },
  { name: "Chest Dip (Weighted)", primary_muscle: "chest", secondary_muscles: ["triceps"], equipment: "bodyweight" },
  { name: "Push-Up", primary_muscle: "chest", secondary_muscles: ["triceps", "front_delt"], equipment: "bodyweight" },
  { name: "Machine Chest Press", primary_muscle: "chest", secondary_muscles: ["triceps"], equipment: "machine" },
  // Back
  { name: "Weighted Pull-Up", primary_muscle: "lats", secondary_muscles: ["biceps", "rear_delt"], equipment: "bodyweight" },
  { name: "Lat Pulldown (Wide Grip)", primary_muscle: "lats", secondary_muscles: ["biceps"], equipment: "cable" },
  { name: "Lat Pulldown (Neutral Grip)", primary_muscle: "lats", secondary_muscles: ["biceps"], equipment: "cable" },
  { name: "Cable Row (Neutral Grip)", primary_muscle: "mid_back", secondary_muscles: ["biceps", "rear_delt"], equipment: "cable" },
  { name: "Barbell Row (Overhand)", primary_muscle: "mid_back", secondary_muscles: ["biceps", "lats"], equipment: "barbell" },
  { name: "Barbell Row (Underhand)", primary_muscle: "mid_back", secondary_muscles: ["biceps", "lats"], equipment: "barbell" },
  { name: "Chest-Supported Row (Dumbbell)", primary_muscle: "mid_back", secondary_muscles: ["rear_delt", "biceps"], equipment: "dumbbell" },
  { name: "Single-Arm Dumbbell Row", primary_muscle: "lats", secondary_muscles: ["mid_back", "biceps"], equipment: "dumbbell" },
  { name: "Face Pull", primary_muscle: "rear_delt", secondary_muscles: ["rotator_cuff", "traps"], equipment: "cable" },
  { name: "Straight-Arm Pulldown", primary_muscle: "lats", secondary_muscles: [], equipment: "cable" },
  { name: "Meadows Row", primary_muscle: "lats", secondary_muscles: ["mid_back"], equipment: "barbell" },
  // Shoulders
  { name: "Seated Dumbbell Overhead Press", primary_muscle: "front_delt", secondary_muscles: ["side_delt", "triceps"], equipment: "dumbbell" },
  { name: "Barbell Overhead Press", primary_muscle: "front_delt", secondary_muscles: ["side_delt", "triceps"], equipment: "barbell" },
  { name: "Cable Lateral Raise", primary_muscle: "side_delt", secondary_muscles: [], equipment: "cable" },
  { name: "Dumbbell Lateral Raise", primary_muscle: "side_delt", secondary_muscles: [], equipment: "dumbbell" },
  { name: "Rear Delt Fly (Machine)", primary_muscle: "rear_delt", secondary_muscles: [], equipment: "machine" },
  { name: "Rear Delt Fly (Dumbbell)", primary_muscle: "rear_delt", secondary_muscles: [], equipment: "dumbbell" },
  { name: "Upright Row (Cable)", primary_muscle: "side_delt", secondary_muscles: ["traps"], equipment: "cable" },
  // Biceps
  { name: "EZ-Bar Curl", primary_muscle: "biceps", secondary_muscles: ["brachialis"], equipment: "barbell" },
  { name: "EZ-Bar Preacher Curl", primary_muscle: "biceps", secondary_muscles: [], equipment: "barbell" },
  { name: "Incline Dumbbell Curl", primary_muscle: "biceps", secondary_muscles: ["brachialis"], equipment: "dumbbell" },
  { name: "Cable Curl", primary_muscle: "biceps", secondary_muscles: [], equipment: "cable" },
  { name: "Hammer Curl", primary_muscle: "brachialis", secondary_muscles: ["biceps"], equipment: "dumbbell" },
  { name: "Concentration Curl", primary_muscle: "biceps", secondary_muscles: [], equipment: "dumbbell" },
  // Triceps
  { name: "Tricep Rope Pushdown", primary_muscle: "triceps", secondary_muscles: [], equipment: "cable" },
  { name: "Overhead Tricep Extension (EZ-Bar)", primary_muscle: "triceps", secondary_muscles: [], equipment: "barbell" },
  { name: "Tricep Dip (Weighted)", primary_muscle: "triceps", secondary_muscles: ["chest", "front_delt"], equipment: "bodyweight" },
  { name: "Skull Crusher", primary_muscle: "triceps", secondary_muscles: [], equipment: "barbell" },
  { name: "Tricep Kickback", primary_muscle: "triceps", secondary_muscles: [], equipment: "dumbbell" },
  // Quads
  { name: "Barbell Back Squat", primary_muscle: "quads", secondary_muscles: ["glutes", "hamstrings"], equipment: "barbell" },
  { name: "Barbell Front Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "barbell" },
  { name: "Hack Squat (Machine)", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "machine" },
  { name: "Leg Press", primary_muscle: "quads", secondary_muscles: ["glutes", "hamstrings"], equipment: "machine" },
  { name: "Leg Extension (Machine)", primary_muscle: "quads", secondary_muscles: [], equipment: "machine" },
  { name: "Bulgarian Split Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "dumbbell" },
  { name: "Goblet Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "dumbbell" },
  { name: "Sissy Squat", primary_muscle: "quads", secondary_muscles: [], equipment: "bodyweight" },
  // Hamstrings / Glutes
  { name: "Romanian Deadlift", primary_muscle: "hamstrings", secondary_muscles: ["glutes", "lower_back"], equipment: "barbell" },
  { name: "Conventional Deadlift", primary_muscle: "lower_back", secondary_muscles: ["hamstrings", "glutes", "quads"], equipment: "barbell" },
  { name: "Sumo Deadlift", primary_muscle: "glutes", secondary_muscles: ["hamstrings", "quads"], equipment: "barbell" },
  { name: "Leg Curl (Machine)", primary_muscle: "hamstrings", secondary_muscles: [], equipment: "machine" },
  { name: "Nordic Hamstring Curl", primary_muscle: "hamstrings", secondary_muscles: [], equipment: "bodyweight" },
  { name: "Hip Thrust (Barbell)", primary_muscle: "glutes", secondary_muscles: ["hamstrings"], equipment: "barbell" },
  { name: "Cable Pull-Through", primary_muscle: "glutes", secondary_muscles: ["hamstrings"], equipment: "cable" },
  { name: "Glute Kickback (Cable)", primary_muscle: "glutes", secondary_muscles: [], equipment: "cable" },
  // Calves
  { name: "Standing Calf Raise", primary_muscle: "calves", secondary_muscles: [], equipment: "machine" },
  { name: "Seated Calf Raise", primary_muscle: "calves", secondary_muscles: [], equipment: "machine" },
  { name: "Donkey Calf Raise", primary_muscle: "calves", secondary_muscles: [], equipment: "machine" },
  // Abs / Core
  { name: "Cable Crunch", primary_muscle: "abs", secondary_muscles: [], equipment: "cable" },
  { name: "Hanging Leg Raise", primary_muscle: "abs", secondary_muscles: [], equipment: "bodyweight" },
  { name: "Ab Wheel Rollout", primary_muscle: "abs", secondary_muscles: ["lower_back"], equipment: "other" },
  { name: "Plank", primary_muscle: "abs", secondary_muscles: ["lower_back"], equipment: "bodyweight" },
  { name: "Decline Sit-Up", primary_muscle: "abs", secondary_muscles: [], equipment: "bodyweight" },
  // Traps
  { name: "Barbell Shrug", primary_muscle: "traps", secondary_muscles: [], equipment: "barbell" },
  { name: "Dumbbell Shrug", primary_muscle: "traps", secondary_muscles: [], equipment: "dumbbell" },
  // Forearms
  { name: "Wrist Curl", primary_muscle: "forearms", secondary_muscles: [], equipment: "barbell" },
  { name: "Reverse Curl", primary_muscle: "forearms", secondary_muscles: ["biceps"], equipment: "barbell" },
  // Compound
  { name: "Incline Barbell Press", primary_muscle: "chest", secondary_muscles: ["front_delt", "triceps"], equipment: "barbell" },
  { name: "T-Bar Row", primary_muscle: "mid_back", secondary_muscles: ["lats", "biceps"], equipment: "barbell" },
  { name: "Smith Machine Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "machine" },
  { name: "Close-Grip Bench Press", primary_muscle: "triceps", secondary_muscles: ["chest", "front_delt"], equipment: "barbell" },
  { name: "Seated Cable Row (Wide Grip)", primary_muscle: "mid_back", secondary_muscles: ["rear_delt"], equipment: "cable" },
  { name: "Dumbbell Row", primary_muscle: "lats", secondary_muscles: ["mid_back", "biceps"], equipment: "dumbbell" },
  { name: "Arnold Press", primary_muscle: "front_delt", secondary_muscles: ["side_delt"], equipment: "dumbbell" },
  { name: "Pec Dec (Machine Fly)", primary_muscle: "chest", secondary_muscles: [], equipment: "machine" },
  { name: "Seated Row (Machine)", primary_muscle: "mid_back", secondary_muscles: ["biceps"], equipment: "machine" },
  { name: "Hack Deadlift", primary_muscle: "quads", secondary_muscles: ["glutes", "hamstrings"], equipment: "barbell" },
  { name: "Good Morning", primary_muscle: "hamstrings", secondary_muscles: ["lower_back", "glutes"], equipment: "barbell" },
  { name: "Leg Press (Narrow Stance)", primary_muscle: "quads", secondary_muscles: [], equipment: "machine" },
  { name: "Spider Curl", primary_muscle: "biceps", secondary_muscles: [], equipment: "barbell" },
  { name: "JM Press", primary_muscle: "triceps", secondary_muscles: ["chest"], equipment: "barbell" },
  { name: "Zercher Squat", primary_muscle: "quads", secondary_muscles: ["glutes", "core"], equipment: "barbell" },
];
