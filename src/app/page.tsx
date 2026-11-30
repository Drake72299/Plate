"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MacroMeters } from "@/components/MacroMeters";
import { api, formatDateLabel, localTodayISO } from "@/lib/client";
import type { TodaySummary } from "@/lib/types";

export default function TodayPage() {
  const [data, setData] = useState<TodaySummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await api<TodaySummary>(
        `/api/today?date=${encodeURIComponent(localTodayISO())}`,
      );
      setData(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function removeMeal(id: string) {
    setBusy(true);
    try {
      await api(`/api/meals?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove meal");
    } finally {
      setBusy(false);
    }
  }

  if (!data && !error) {
    return <div className="loading">Loading today&apos;s plate…</div>;
  }

  if (error && !data) {
    return (
      <div className="loading">
        <div className="panel" style={{ maxWidth: 420 }}>
          <h3>Could not load Plate</h3>
          <p className="muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const slots = ["breakfast", "lunch", "dinner", "snack"] as const;

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker">Hello, {data.viewerName}</div>
          <h1>Plate</h1>
          <p>
            Hit your macros, follow a meal plan, and log the work — all for{" "}
            {formatDateLabel(data.date)}.
          </p>
          <div className="cta-row">
            <Link className="btn" href="/meals">
              Log a meal
            </Link>
            <Link className="btn secondary" href="/workouts">
              Start a workout
            </Link>
          </div>
        </div>
        <MacroMeters totals={data.totals} goals={data.goals} />
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Meals logged</h2>
            <p>What hit the plate today.</p>
          </div>
          <Link className="btn ghost" href="/meals">
            Manage meals
          </Link>
        </div>
        <div className="grid-2">
          {slots.map((slot) => {
            const meals = data.meals.filter((m) => m.meal_slot === slot);
            return (
              <div className="panel" key={slot}>
                <h3 style={{ textTransform: "capitalize" }}>{slot}</h3>
                {meals.length === 0 ? (
                  <div className="empty">Nothing logged yet</div>
                ) : (
                  <div className="list">
                    {meals.map((meal) => (
                      <div className="row" key={meal.id}>
                        <div className="row-main">
                          <strong>{meal.name}</strong>
                          <div className="macros-inline">
                            <span>{meal.calories} kcal</span>
                            <span>P {meal.protein_g}g</span>
                            <span>C {meal.carbs_g}g</span>
                            <span>F {meal.fat_g}g</span>
                          </div>
                        </div>
                        <button
                          className="btn danger"
                          disabled={busy}
                          onClick={() => void removeMeal(meal.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Work completed</h2>
            <p>Sessions logged for today.</p>
          </div>
          <Link className="btn ghost" href="/workouts">
            Open workouts
          </Link>
        </div>
        {data.workouts.length === 0 ? (
          <div className="empty">No workout logged yet — start a template when you&apos;re ready.</div>
        ) : (
          <div className="grid-2">
            {data.workouts.map((workout) => (
              <div className="panel" key={workout.id}>
                <h3>{workout.name}</h3>
                <p className="muted" style={{ marginTop: 0 }}>
                  {workout.focus || "General training"}
                  {workout.duration_min ? ` · ${workout.duration_min} min` : ""}
                </p>
                <div className="list">
                  {workout.sets.map((set) => (
                    <div className="row" key={set.id}>
                      <div className="row-main">
                        <strong>{set.exercise_name}</strong>
                        <span>
                          {set.sets_completed} × {set.reps}
                          {set.weight_lbs != null ? ` @ ${set.weight_lbs} lb` : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
