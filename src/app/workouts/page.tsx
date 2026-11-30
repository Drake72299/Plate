"use client";

import { useCallback, useEffect, useState } from "react";
import { api, formatDateLabel, localTodayISO } from "@/lib/client";
import type { WorkoutLog, WorkoutTemplate } from "@/lib/types";

type WorkoutsBundle = {
  date: string;
  templates: WorkoutTemplate[];
  logs: WorkoutLog[];
};

export default function WorkoutsPage() {
  const [data, setData] = useState<WorkoutsBundle | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customFocus, setCustomFocus] = useState("");
  const [duration, setDuration] = useState(45);

  const load = useCallback(async () => {
    try {
      const next = await api<WorkoutsBundle>(
        `/api/workouts?date=${encodeURIComponent(localTodayISO())}`,
      );
      setData(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workouts");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  async function startTemplate(templateId: string, name: string) {
    setBusy(true);
    try {
      await api("/api/workouts", {
        method: "POST",
        body: JSON.stringify({
          action: "start_template",
          template_id: templateId,
          entry_date: localTodayISO(),
        }),
      });
      setToast(`Logged ${name}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start workout");
    } finally {
      setBusy(false);
    }
  }

  async function logCustom(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/workouts", {
        method: "POST",
        body: JSON.stringify({
          entry_date: localTodayISO(),
          name: customName,
          focus: customFocus,
          duration_min: duration,
          sets: [
            {
              exercise_name: "Main lifts",
              sets_completed: 4,
              reps: "work sets",
            },
          ],
        }),
      });
      setCustomName("");
      setCustomFocus("");
      setToast("Workout logged");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log workout");
    } finally {
      setBusy(false);
    }
  }

  async function removeLog(id: string) {
    setBusy(true);
    try {
      await api(`/api/workouts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!data && !error) {
    return <div className="loading">Loading training floor…</div>;
  }

  if (error && !data) {
    return (
      <div className="loading">
        <div className="panel">
          <h3>Workouts unavailable</h3>
          <p className="muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <>
      <section className="section" style={{ marginTop: "0.5rem" }}>
        <div className="section-head">
          <div>
            <h2>Training floor</h2>
            <p>Run a template or log a session for {formatDateLabel(data.date)}.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Templates</h2>
            <p>Push, pull, and legs ready to go.</p>
          </div>
        </div>
        <div className="grid-3">
          {data.templates.map((template) => (
            <div className="panel" key={template.id}>
              <h3>{template.name}</h3>
              <p className="muted" style={{ marginTop: 0 }}>
                {template.focus}
              </p>
              <div className="list">
                {template.exercises.map((exercise) => (
                  <div className="row" key={exercise.id}>
                    <div className="row-main">
                      <strong>{exercise.name}</strong>
                      <span>
                        {exercise.sets} × {exercise.reps}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="cta-row" style={{ marginTop: "1rem" }}>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => void startTemplate(template.id, template.name)}
                >
                  Log this workout
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="grid-2">
          <form className="panel" onSubmit={(e) => void logCustom(e)}>
            <h3>Quick log</h3>
            <p className="muted" style={{ marginTop: 0 }}>
              Capture a freeform session in seconds.
            </p>
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="w-name">Workout name</label>
                <input
                  id="w-name"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Evening conditioning"
                />
              </div>
              <div className="field">
                <label htmlFor="w-focus">Focus</label>
                <input
                  id="w-focus"
                  value={customFocus}
                  onChange={(e) => setCustomFocus(e.target.value)}
                  placeholder="Cardio · Core"
                />
              </div>
              <div className="field">
                <label htmlFor="w-duration">Minutes</label>
                <input
                  id="w-duration"
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="cta-row" style={{ marginTop: "1rem" }}>
              <button className="btn" disabled={busy || !customName.trim()}>
                Save session
              </button>
            </div>
          </form>

          <div className="panel">
            <h3>Logged today</h3>
            {data.logs.length === 0 ? (
              <div className="empty">No sessions yet.</div>
            ) : (
              <div className="list">
                {data.logs.map((log) => (
                  <div className="row" key={log.id} style={{ alignItems: "flex-start" }}>
                    <div className="row-main">
                      <strong>{log.name}</strong>
                      <span>
                        {log.focus || "General"}
                        {log.duration_min ? ` · ${log.duration_min} min` : ""}
                      </span>
                      {log.sets.map((set) => (
                        <div key={set.id} className="chip">
                          {set.exercise_name}: {set.sets_completed}×{set.reps}
                          {set.weight_lbs != null ? ` @ ${set.weight_lbs}lb` : ""}
                        </div>
                      ))}
                    </div>
                    <button
                      className="btn danger"
                      disabled={busy}
                      onClick={() => void removeLog(log.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {toast ? <div className="toast">{toast}</div> : null}
    </>
  );
}
