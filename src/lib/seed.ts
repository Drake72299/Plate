import { sql } from "./db";
import { DEFAULT_MEAL_PLAN, DEFAULT_WORKOUTS } from "./foods";
import type { AppViewer } from "./auth";

export async function ensureDefaults(viewer: AppViewer) {
  const owner = viewer.sub;
  const stage = viewer.stage;

  const goals = await sql<{ owner: string }>(
    "select owner from goals where owner = $1 and stage = $2",
    [owner, stage],
  );
  if (goals.length === 0) {
    await sql(
      `insert into goals (owner, stage, calories, protein_g, carbs_g, fat_g)
       values ($1, $2, 2200, 160, 220, 70)`,
      [owner, stage],
    );
  }

  const plans = await sql<{ id: string }>(
    "select id from meal_plans where owner = $1 and stage = $2",
    [owner, stage],
  );
  if (plans.length === 0) {
    const planId = crypto.randomUUID();
    await sql(
      `insert into meal_plans (id, owner, stage, name, description)
       values ($1, $2, $3, $4, $5)`,
      [
        planId,
        owner,
        stage,
        DEFAULT_MEAL_PLAN.name,
        DEFAULT_MEAL_PLAN.description,
      ],
    );
    let order = 0;
    for (const item of DEFAULT_MEAL_PLAN.items) {
      await sql(
        `insert into meal_plan_items
          (id, plan_id, meal_slot, name, calories, protein_g, carbs_g, fat_g, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          crypto.randomUUID(),
          planId,
          item.meal_slot,
          item.name,
          item.calories,
          item.protein_g,
          item.carbs_g,
          item.fat_g,
          order++,
        ],
      );
    }
  }

  const templates = await sql<{ id: string }>(
    "select id from workout_templates where owner = $1 and stage = $2",
    [owner, stage],
  );
  if (templates.length === 0) {
    for (const workout of DEFAULT_WORKOUTS) {
      const templateId = crypto.randomUUID();
      await sql(
        `insert into workout_templates (id, owner, stage, name, focus)
         values ($1, $2, $3, $4, $5)`,
        [templateId, owner, stage, workout.name, workout.focus],
      );
      let order = 0;
      for (const exercise of workout.exercises) {
        await sql(
          `insert into workout_exercises
            (id, template_id, name, sets, reps, sort_order)
           values ($1, $2, $3, $4, $5, $6)`,
          [
            crypto.randomUUID(),
            templateId,
            exercise.name,
            exercise.sets,
            exercise.reps,
            order++,
          ],
        );
      }
    }
  }
}

export function todayISO(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
