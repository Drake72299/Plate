import { requireViewer, json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureDefaults, todayISO } from "@/lib/seed";
import type { MealEntry, MacroGoals, WorkoutLog, WorkoutLogSet } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const url = new URL(request.url);
  const date = url.searchParams.get("date") || todayISO();

  const goalsRows = await sql<MacroGoals>(
    `select calories, protein_g, carbs_g, fat_g
     from goals where owner = $1 and stage = $2`,
    [viewer.sub, viewer.stage],
  );
  const goals = goalsRows[0] ?? {
    calories: 2200,
    protein_g: 160,
    carbs_g: 220,
    fat_g: 70,
  };

  const meals = await sql<MealEntry>(
    `select id, entry_date::text as entry_date, meal_slot, name, calories,
            protein_g, carbs_g, fat_g
     from meal_entries
     where owner = $1 and stage = $2 and entry_date = $3::date
     order by created_at asc`,
    [viewer.sub, viewer.stage, date],
  );

  const workouts = await sql<Omit<WorkoutLog, "sets"> & { duration_min: number | null }>(
    `select id, entry_date::text as entry_date, name, focus, duration_min,
            notes, completed
     from workout_logs
     where owner = $1 and stage = $2 and entry_date = $3::date
     order by created_at asc`,
    [viewer.sub, viewer.stage, date],
  );

  const logsWithSets: WorkoutLog[] = [];
  for (const workout of workouts) {
    const sets = await sql<WorkoutLogSet>(
      `select id, exercise_name, sets_completed, reps, weight_lbs, sort_order
       from workout_log_sets
       where log_id = $1
       order by sort_order asc`,
      [workout.id],
    );
    logsWithSets.push({ ...workout, sets });
  }

  const totals = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + Number(meal.calories),
      protein_g: acc.protein_g + Number(meal.protein_g),
      carbs_g: acc.carbs_g + Number(meal.carbs_g),
      fat_g: acc.fat_g + Number(meal.fat_g),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );

  return json({
    date,
    goals,
    meals,
    workouts: logsWithSets,
    totals,
    viewerName: viewer.name || "Athlete",
  });
}
