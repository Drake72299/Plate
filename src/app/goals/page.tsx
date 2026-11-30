"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { MacroGoals } from "@/lib/types";

export default function GoalsPage() {
  const [goals, setGoals] = useState<MacroGoals | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await api<MacroGoals>("/api/goals");
      setGoals(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load goals");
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

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!goals) return;
    setBusy(true);
    try {
      const next = await api<MacroGoals>("/api/goals", {
        method: "PUT",
        body: JSON.stringify(goals),
      });
      setGoals(next);
      setToast("Goals updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save goals");
    } finally {
      setBusy(false);
    }
  }

  if (!goals && !error) {
    return <div className="loading">Loading targets…</div>;
  }

  if (error && !goals) {
    return (
      <div className="loading">
        <div className="panel">
          <h3>Goals unavailable</h3>
          <p className="muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!goals) return null;

  return (
    <>
      <section className="section" style={{ marginTop: "0.5rem" }}>
        <div className="section-head">
          <div>
            <h2>Daily targets</h2>
            <p>Set the macros Plate measures every meal against.</p>
          </div>
        </div>
        <form className="panel" onSubmit={(e) => void save(e)} style={{ maxWidth: 560 }}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="g-cal">Calories</label>
              <input
                id="g-cal"
                type="number"
                min={800}
                max={6000}
                value={goals.calories}
                onChange={(e) =>
                  setGoals({ ...goals, calories: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="g-pro">Protein (g)</label>
              <input
                id="g-pro"
                type="number"
                min={20}
                max={400}
                value={goals.protein_g}
                onChange={(e) =>
                  setGoals({ ...goals, protein_g: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="g-carb">Carbs (g)</label>
              <input
                id="g-carb"
                type="number"
                min={20}
                max={800}
                value={goals.carbs_g}
                onChange={(e) =>
                  setGoals({ ...goals, carbs_g: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="g-fat">Fat (g)</label>
              <input
                id="g-fat"
                type="number"
                min={10}
                max={300}
                value={goals.fat_g}
                onChange={(e) =>
                  setGoals({ ...goals, fat_g: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <div className="cta-row" style={{ marginTop: "1rem" }}>
            <button className="btn" disabled={busy}>
              Save goals
            </button>
          </div>
        </form>
      </section>
      {toast ? <div className="toast">{toast}</div> : null}
    </>
  );
}
