import { requireViewer, json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureDefaults, todayISO } from "@/lib/seed";
import type {
  WorkoutExercise,
  WorkoutLog,
  WorkoutLogSet,
  WorkoutTemplate,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const url = new URL(request.url);
  const date = url.searchParams.get("date") || todayISO();

  const templatesRaw = await sql<{ id: string; name: string; focus: string }>(
    `select id, name, focus from workout_templates
     where owner = $1 and stage = $2
     order by created_at asc`,
    [viewer.sub, viewer.stage],
  );

  const templates: WorkoutTemplate[] = [];
  for (const template of templatesRaw) {
    const exercises = await sql<WorkoutExercise>(
      `select id, name, sets, reps, sort_order
       from workout_exercises where template_id = $1
       order by sort_order asc`,
      [template.id],
    );
    templates.push({ ...template, exercises });
  }

  const logsRaw = await sql<Omit<WorkoutLog, "sets">>(
    `select id, entry_date::text as entry_date, name, focus, duration_min,
            notes, completed
     from workout_logs
     where owner = $1 and stage = $2 and entry_date = $3::date
     order by created_at asc`,
    [viewer.sub, viewer.stage, date],
  );

  const logs: WorkoutLog[] = [];
  for (const log of logsRaw) {
    const sets = await sql<WorkoutLogSet>(
      `select id, exercise_name, sets_completed, reps, weight_lbs, sort_order
       from workout_log_sets where log_id = $1 order by sort_order asc`,
      [log.id],
    );
    logs.push({ ...log, sets });
  }

  return json({ date, templates, logs });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureDefaults(viewer);

  const body = (await request.json()) as {
    action?: string;
    template_id?: string;
    entry_date?: string;
    name?: string;
    focus?: string;
    duration_min?: number | null;
    notes?: string;
    sets?: Array<{
      exercise_name: string;
      sets_completed: number;
      reps: string;
      weight_lbs?: number | null;
    }>;
  };

  if (body.action === "start_template") {
    if (!body.template_id) {
      return json({ error: "template_id_required" }, { status: 400 });
    }
    const templates = await sql<{ id: string; name: string; focus: string }>(
      `select id, name, focus from workout_templates
       where id = $1 and owner = $2 and stage = $3`,
      [body.template_id, viewer.sub, viewer.stage],
    );
    if (templates.length === 0) return json({ error: "not_found" }, { status: 404 });
    const template = templates[0];
    const exercises = await sql<WorkoutExercise>(
      `select id, name, sets, reps, sort_order
       from workout_exercises where template_id = $1 order by sort_order asc`,
      [template.id],
    );

    const logId = crypto.randomUUID();
    const entry_date = body.entry_date || todayISO();
    await sql(
      `insert into workout_logs
        (id, owner, stage, entry_date, name, focus, duration_min, notes, completed)
       values ($1, $2, $3, $4::date, $5, $6, null, '', true)`,
      [logId, viewer.sub, viewer.stage, entry_date, template.name, template.focus],
    );

    const sets: WorkoutLogSet[] = [];
    let order = 0;
    for (const exercise of exercises) {
      const setId = crypto.randomUUID();
      await sql(
        `insert into workout_log_sets
          (id, log_id, exercise_name, sets_completed, reps, weight_lbs, sort_order)
         values ($1, $2, $3, $4, $5, null, $6)`,
        [
          setId,
          logId,
          exercise.name,
          exercise.sets,
          exercise.reps,
          order++,
        ],
      );
      sets.push({
        id: setId,
        exercise_name: exercise.name,
        sets_completed: exercise.sets,
        reps: exercise.reps,
        weight_lbs: null,
        sort_order: order - 1,
      });
    }

    return json({
      log: {
        id: logId,
        entry_date,
        name: template.name,
        focus: template.focus,
        duration_min: null,
        notes: "",
        completed: true,
        sets,
      },
    });
  }

  const name = (body.name || "").trim().slice(0, 80);
  if (!name) return json({ error: "name_required" }, { status: 400 });
  const entry_date = body.entry_date || todayISO();
  const logId = crypto.randomUUID();
  const duration =
    body.duration_min == null || body.duration_min === undefined
      ? null
      : Math.max(1, Math.round(Number(body.duration_min)));

  await sql(
    `insert into workout_logs
      (id, owner, stage, entry_date, name, focus, duration_min, notes, completed)
     values ($1, $2, $3, $4::date, $5, $6, $7, $8, true)`,
    [
      logId,
      viewer.sub,
      viewer.stage,
      entry_date,
      name,
      (body.focus || "").trim().slice(0, 120),
      duration,
      (body.notes || "").trim().slice(0, 500),
    ],
  );

  const setsIn = Array.isArray(body.sets) ? body.sets.slice(0, 30) : [];
  const sets: WorkoutLogSet[] = [];
  let order = 0;
  for (const set of setsIn) {
    const setId = crypto.randomUUID();
    const weight =
      set.weight_lbs == null || set.weight_lbs === undefined
        ? null
        : Math.max(0, Number(set.weight_lbs));
    await sql(
      `insert into workout_log_sets
        (id, log_id, exercise_name, sets_completed, reps, weight_lbs, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        setId,
        logId,
        String(set.exercise_name || "Exercise").slice(0, 80),
        Math.max(1, Math.round(Number(set.sets_completed) || 1)),
        String(set.reps || "8").slice(0, 40),
        weight,
        order++,
      ],
    );
    sets.push({
      id: setId,
      exercise_name: String(set.exercise_name || "Exercise").slice(0, 80),
      sets_completed: Math.max(1, Math.round(Number(set.sets_completed) || 1)),
      reps: String(set.reps || "8").slice(0, 40),
      weight_lbs: weight,
      sort_order: order - 1,
    });
  }

  return json({
    log: {
      id: logId,
      entry_date,
      name,
      focus: (body.focus || "").trim().slice(0, 120),
      duration_min: duration,
      notes: (body.notes || "").trim().slice(0, 500),
      completed: true,
      sets,
    },
  });
}

export async function DELETE(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return json({ error: "id_required" }, { status: 400 });

  const owned = await sql<{ id: string }>(
    `select id from workout_logs where id = $1 and owner = $2 and stage = $3`,
    [id, viewer.sub, viewer.stage],
  );
  if (owned.length === 0) return json({ error: "not_found" }, { status: 404 });

  await sql(`delete from workout_log_sets where log_id = $1`, [id]);
  await sql(`delete from workout_logs where id = $1`, [id]);
  return json({ ok: true });
}
