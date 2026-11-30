import { requireViewer, json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureDefaults, todayISO } from "@/lib/seed";
import type { MealPlan, MealPlanItem, MealSlot } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const plans = await sql<{ id: string; name: string; description: string }>(
    `select id, name, description from meal_plans
     where owner = $1 and stage = $2
     order by created_at asc`,
    [viewer.sub, viewer.stage],
  );

  const result: MealPlan[] = [];
  for (const plan of plans) {
    const items = await sql<MealPlanItem>(
      `select id, meal_slot, name, calories, protein_g, carbs_g, fat_g, sort_order
       from meal_plan_items where plan_id = $1 order by sort_order asc`,
      [plan.id],
    );
    result.push({ ...plan, items });
  }
  return json({ plans: result });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const body = (await request.json()) as {
    action?: string;
    plan_id?: string;
    entry_date?: string;
    name?: string;
    description?: string;
    items?: Array<{
      meal_slot: MealSlot;
      name: string;
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
    }>;
  };

  if (body.action === "apply") {
    if (!body.plan_id) return json({ error: "plan_id_required" }, { status: 400 });
    const owned = await sql<{ id: string }>(
      `select id from meal_plans where id = $1 and owner = $2 and stage = $3`,
      [body.plan_id, viewer.sub, viewer.stage],
    );
    if (owned.length === 0) return json({ error: "not_found" }, { status: 404 });

    const items = await sql<MealPlanItem>(
      `select id, meal_slot, name, calories, protein_g, carbs_g, fat_g, sort_order
       from meal_plan_items where plan_id = $1 order by sort_order asc`,
      [body.plan_id],
    );
    const entry_date = body.entry_date || todayISO();
    const created = [];
    for (const item of items) {
      const id = crypto.randomUUID();
      await sql(
        `insert into meal_entries
          (id, owner, stage, entry_date, meal_slot, name, calories, protein_g, carbs_g, fat_g)
         values ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10)`,
        [
          id,
          viewer.sub,
          viewer.stage,
          entry_date,
          item.meal_slot,
          item.name,
          item.calories,
          item.protein_g,
          item.carbs_g,
          item.fat_g,
        ],
      );
      created.push(id);
    }
    return json({ ok: true, created: created.length, entry_date });
  }

  const name = (body.name || "").trim().slice(0, 80);
  if (!name) return json({ error: "name_required" }, { status: 400 });
  const items = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  if (items.length === 0) return json({ error: "items_required" }, { status: 400 });

  const planId = crypto.randomUUID();
  await sql(
    `insert into meal_plans (id, owner, stage, name, description)
     values ($1, $2, $3, $4, $5)`,
    [
      planId,
      viewer.sub,
      viewer.stage,
      name,
      (body.description || "").trim().slice(0, 240),
    ],
  );

  let order = 0;
  const savedItems: MealPlanItem[] = [];
  for (const item of items) {
    const id = crypto.randomUUID();
    await sql(
      `insert into meal_plan_items
        (id, plan_id, meal_slot, name, calories, protein_g, carbs_g, fat_g, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        planId,
        item.meal_slot,
        String(item.name).slice(0, 120),
        Math.max(0, Math.round(Number(item.calories) || 0)),
        Math.max(0, Number(item.protein_g) || 0),
        Math.max(0, Number(item.carbs_g) || 0),
        Math.max(0, Number(item.fat_g) || 0),
        order++,
      ],
    );
    savedItems.push({
      id,
      meal_slot: item.meal_slot,
      name: String(item.name).slice(0, 120),
      calories: Math.max(0, Math.round(Number(item.calories) || 0)),
      protein_g: Math.max(0, Number(item.protein_g) || 0),
      carbs_g: Math.max(0, Number(item.carbs_g) || 0),
      fat_g: Math.max(0, Number(item.fat_g) || 0),
      sort_order: order - 1,
    });
  }

  return json({
    plan: {
      id: planId,
      name,
      description: (body.description || "").trim().slice(0, 240),
      items: savedItems,
    },
  });
}
