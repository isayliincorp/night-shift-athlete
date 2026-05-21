export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface PhaseTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserProfile {
  name?: string;
  height_in?: number;
  starting_weight?: number;
  goal_weight?: number;
  dob?: string;
  schedule_type?: "rotating_nights" | "fixed_nights" | "days";
  training_time?: string;
  current_phase?: "cut" | "maintenance" | "bulk";
  openai_api_key?: string;
  openai_model?: string;
  ai_features_enabled?: boolean;
  shift_days?: number[];
  phases?: {
    cut: PhaseTargets;
    maintenance: PhaseTargets;
    bulk: PhaseTargets;
  };
}

// Explicit row types (no circular Omit references)
export interface BodyLogRow {
  id: string; user_id: string; date: string;
  weight_lb: number | null; waist_in: number | null; neck_in: number | null;
  notes: string | null; photo_urls: Json; created_at: string;
}
export interface BodyLogInsert {
  user_id: string; date: string;
  weight_lb?: number | null; waist_in?: number | null; neck_in?: number | null;
  notes?: string | null; photo_urls?: Json;
}

export interface NutritionLogRow {
  id: string; user_id: string; date: string; meal_slot: number;
  food_name: string; calories: number; protein_g: number;
  carbs_g: number; fat_g: number; fiber_g: number;
  serving_size: number; serving_unit: string; source: string; created_at: string;
}
export interface NutritionLogInsert {
  user_id: string; date: string; meal_slot: number;
  food_name: string; calories: number; protein_g: number;
  carbs_g: number; fat_g: number; fiber_g?: number;
  serving_size?: number; serving_unit?: string; source?: string;
}

export interface WorkoutRow {
  id: string; user_id: string; session_type: string;
  started_at: string; finished_at: string | null;
  notes: string | null; total_volume_lb: number;
  duration_mins: number | null; pr_count: number; ai_summary: string | null;
}
export interface WorkoutInsert {
  user_id: string; session_type: string; started_at?: string;
  finished_at?: string | null; notes?: string | null;
  total_volume_lb?: number; duration_mins?: number | null;
  pr_count?: number; ai_summary?: string | null;
}
export interface WorkoutUpdate {
  finished_at?: string | null; notes?: string | null;
  total_volume_lb?: number; duration_mins?: number | null;
  pr_count?: number; ai_summary?: string | null;
}

export interface WorkoutSetRow {
  id: string; workout_id: string; user_id: string;
  exercise_name: string; exercise_id: string | null;
  set_number: number; weight_lb: number; reps: number;
  rir: number; completed: boolean; created_at: string;
}
export interface WorkoutSetInsert {
  workout_id: string; user_id: string; exercise_name: string;
  exercise_id?: string | null; set_number: number;
  weight_lb: number; reps: number; rir: number; completed?: boolean;
}

export interface ExerciseRow {
  id: string; user_id: string | null; name: string;
  primary_muscle: string; secondary_muscles: string[];
  equipment: string; instructions: string; is_custom: boolean; created_at: string;
}
export interface ExerciseInsert {
  user_id?: string | null; name: string; primary_muscle: string;
  secondary_muscles?: string[]; equipment?: string;
  instructions?: string; is_custom?: boolean;
}

export interface ProgramSessionRow {
  id: string; user_id: string; name: string; focus: string;
  session_type: string; exercises: Json; created_at: string;
}
export interface ProgramSessionInsert {
  user_id: string; name: string; focus?: string;
  session_type: string; exercises: Json;
}

export interface DocumentRow {
  id: string; user_id: string; filename: string; file_url: string;
  extracted_text: string | null; processed_json: Json | null;
  is_active: boolean; upload_date: string;
}
export interface DocumentInsert {
  user_id: string; filename: string; file_url?: string;
  extracted_text?: string | null; processed_json?: Json | null;
  is_active?: boolean;
}

export interface AIConversationRow {
  id: string; user_id: string; title: string;
  created_at: string; updated_at: string;
}
export interface AIConversationInsert {
  user_id: string; title?: string;
}

export interface AIMessageRow {
  id: string; conversation_id: string; user_id: string;
  role: "user" | "assistant" | "system"; content: string; created_at: string;
}
export interface AIMessageInsert {
  conversation_id: string; user_id: string;
  role: "user" | "assistant" | "system"; content: string;
}

export interface DailyCheckinRow {
  id: string; user_id: string; date: string;
  sleep_hours: number | null; sleep_quality: number | null;
  fatigue: number | null; mood: number | null;
  steps: number | null; supplement_log: Json | null;
}
export interface DailyCheckinUpsert {
  user_id: string; date: string;
  sleep_hours?: number | null; sleep_quality?: number | null;
  fatigue?: number | null; mood?: number | null;
  steps?: number | null; supplement_log?: Json | null;
}

export interface SupplementStackRow {
  id: string; user_id: string; name: string;
  dose_mg: number | null; timing: string; is_active: boolean;
}
export interface SupplementStackInsert {
  user_id: string; name: string;
  dose_mg?: number | null; timing?: string; is_active?: boolean;
}

export interface Database {
  public: {
    Tables: {
      users: {
        Row: { id: string; email: string; created_at: string; profile: UserProfile };
        Insert: { id: string; email: string; created_at?: string; profile?: UserProfile };
        Update: { profile?: UserProfile };
      };
      body_logs: {
        Row: BodyLogRow;
        Insert: BodyLogInsert;
        Update: Partial<BodyLogInsert>;
      };
      nutrition_logs: {
        Row: NutritionLogRow;
        Insert: NutritionLogInsert;
        Update: Partial<NutritionLogInsert>;
      };
      workouts: {
        Row: WorkoutRow;
        Insert: WorkoutInsert;
        Update: WorkoutUpdate;
      };
      workout_sets: {
        Row: WorkoutSetRow;
        Insert: WorkoutSetInsert;
        Update: Partial<WorkoutSetInsert>;
      };
      exercises: {
        Row: ExerciseRow;
        Insert: ExerciseInsert;
        Update: Partial<ExerciseInsert>;
      };
      program_sessions: {
        Row: ProgramSessionRow;
        Insert: ProgramSessionInsert;
        Update: Partial<ProgramSessionInsert>;
      };
      documents: {
        Row: DocumentRow;
        Insert: DocumentInsert;
        Update: Partial<DocumentInsert>;
      };
      ai_conversations: {
        Row: AIConversationRow;
        Insert: AIConversationInsert;
        Update: Partial<AIConversationInsert>;
      };
      ai_messages: {
        Row: AIMessageRow;
        Insert: AIMessageInsert;
        Update: Partial<AIMessageInsert>;
      };
      daily_checkins: {
        Row: DailyCheckinRow;
        Insert: DailyCheckinUpsert;
        Update: DailyCheckinUpsert;
      };
      supplement_stack: {
        Row: SupplementStackRow;
        Insert: SupplementStackInsert;
        Update: Partial<SupplementStackInsert>;
      };
    };
  };
}

// Convenience aliases
export type BodyLog = BodyLogRow;
export type NutritionLog = NutritionLogRow;
export type Workout = WorkoutRow;
export type WorkoutSet = WorkoutSetRow;
export type Exercise = ExerciseRow;
export type ProgramSession = ProgramSessionRow;
export type Document = DocumentRow;
export type AIConversation = AIConversationRow;
export type AIMessage = AIMessageRow;
export type DailyCheckin = DailyCheckinRow;
export type SupplementStack = SupplementStackRow;

export interface SessionExercise {
  exercise_name: string;
  sets: number;
  rep_range_low: number;
  rep_range_high: number;
  rir_target: number;
  rest_secs: number;
  notes?: string;
}

export interface ActiveSet {
  set_number: number;
  weight_lb: number;
  reps: number;
  rir: number;
  completed: boolean;
}

export interface ActiveExercise {
  exercise_name: string;
  exercise_id?: string;
  sets: ActiveSet[];
  target_sets: number;
  rep_range_low: number;
  rep_range_high: number;
  rir_target: number;
  rest_secs: number;
  notes?: string;
  previous_best?: { weight_lb: number; reps: number } | null;
}
