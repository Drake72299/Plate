export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export type MacroGoals = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type MealEntry = {
  id: string;
  entry_date: string;
  meal_slot: MealSlot;
  name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type MealPlanItem = {
  id: string;
  meal_slot: MealSlot;
  name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  sort_order: number;
};

export type MealPlan = {
  id: string;
  name: string;
  description: string;
  items: MealPlanItem[];
};

export type WorkoutExercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  sort_order: number;
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  focus: string;
  exercises: WorkoutExercise[];
};

export type WorkoutLogSet = {
  id: string;
  exercise_name: string;
  sets_completed: number;
  reps: string;
  weight_lbs: number | null;
  sort_order: number;
};

export type WorkoutLog = {
  id: string;
  entry_date: string;
  name: string;
  focus: string;
  duration_min: number | null;
  notes: string;
  completed: boolean;
  sets: WorkoutLogSet[];
};

export type FoodItem = {
  name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  tags: string[];
};

export type TodaySummary = {
  date: string;
  goals: MacroGoals;
  meals: MealEntry[];
  workouts: WorkoutLog[];
  totals: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
  viewerName: string;
};
