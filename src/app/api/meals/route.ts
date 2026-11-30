import { requireViewer, json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureDefaults, todayISO } from "@/lib/seed";
import type { MealEntry, MealSlot } from "@/lib/types";

export const dynamic = "force-dynamic";

const SLOTS = new Set(["breakfast", "lunch", "dinner", "snack"]);

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const url = new URL(request.url);
  const date = url.searchParams.get("date") || todayISO();

  const meals = await sql<MealEntry>(
    `select id, entry_date::text as entry_date, meal_slot, name, calories,
            protein_g, carbs_g, fat_g
     from meal_entries
     where owner = $1 and stage = $2 and entry_date = $3::date
     order by created_at asc`,
    [viewer.sub, viewer.stage, date],
  );
  return json({ date, meals });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const body = (await request.json()) as {
    entry_date?: string;
    meal_slot?: string;
    name?: string;
    calories?: number;
    protein_g?: number;
    carbs_g?: number;
    fat_g?: number;
  };

  const meal_slot = body.meal_slot;
  if (!meal_slot || !SLOTS.has(meal_slot)) {
    return json({ error: "invalid_meal_slot" }, { status: 400 });
  }
  const name = (body.name || "").trim().slice(0, 120);
  if (!name) return json({ error: "name_required" }, { status: 400 });

  const entry_date = body.entry_date || todayISO();
  const calories = Math.max(0, Math.round(Number(body.calories) || 0));
  const protein_g = Math.max(0, Number(body.protein_g) || 0);
  const carbs_g = Math.max(0, Number(body.carbs_g) || 0);
  const fat_g = Math.max(0, Number(body.fat_g) || 0);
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
      meal_slot as MealSlot,
      name,
      calories,
      protein_g,
      carbs_g,
      fat_g,
    ],
  );

  return json({
    id,
    entry_date,
    meal_slot,
    name,
    calories,
    protein_g,
    carbs_g,
    fat_g,
  });
}

export async function DELETE(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return json({ error: "id_required" }, { status: 400 });

  await sql(
    `delete from meal_entries where id = $1 and owner = $2 and stage = $3`,
    [id, viewer.sub, viewer.stage],
  );
  return json({ ok: true });
}
