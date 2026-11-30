import { requireViewer, json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureDefaults } from "@/lib/seed";
import type { MacroGoals } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const rows = await sql<MacroGoals>(
    `select calories, protein_g, carbs_g, fat_g
     from goals where owner = $1 and stage = $2`,
    [viewer.sub, viewer.stage],
  );
  return json(rows[0]);
}

export async function PUT(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const body = (await request.json()) as Partial<MacroGoals>;
  const calories = clampInt(body.calories, 800, 6000, 2200);
  const protein_g = clampInt(body.protein_g, 20, 400, 160);
  const carbs_g = clampInt(body.carbs_g, 20, 800, 220);
  const fat_g = clampInt(body.fat_g, 10, 300, 70);

  await sql(
    `update goals
     set calories = $3, protein_g = $4, carbs_g = $5, fat_g = $6, updated_at = now()
     where owner = $1 and stage = $2`,
    [viewer.sub, viewer.stage, calories, protein_g, carbs_g, fat_g],
  );

  return json({ calories, protein_g, carbs_g, fat_g });
}

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
