"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MacroMeters } from "@/components/MacroMeters";
import { api, formatDateLabel, localTodayISO } from "@/lib/client";
import type {
  FoodItem,
  MacroGoals,
  MealEntry,
  MealPlan,
  MealSlot,
} from "@/lib/types";

type TodayBundle = {
  date: string;
  goals: MacroGoals;
  meals: MealEntry[];
  totals: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
};

const SLOTS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

export default function MealsPage() {
  const [bundle, setBundle] = useState<TodayBundle | null>(null);
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [query, setQuery] = useState("");
  const [slot, setSlot] = useState<MealSlot>("lunch");
  const [name, setName] = useState("");
  const [calories, setCalories] = useState(0);
  const [protein, setProtein] = useState(0);
  const [carbs, setCarbs] = useState(0);
  const [fat, setFat] = useState(0);
  const [selectedFood, setSelectedFood] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const date = localTodayISO();
      const [today, planData, foodData] = await Promise.all([
        api<TodayBundle>(`/api/today?date=${encodeURIComponent(date)}`),
        api<{ plans: MealPlan[] }>("/api/plans"),
        api<{ foods: FoodItem[] }>("/api/foods"),
      ]);
      setBundle(today);
      setPlans(planData.plans);
      setFoods(foodData.foods);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load meals");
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

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.tags.some((tag) => tag.includes(q)),
    );
  }, [foods, query]);

  function pickFood(food: FoodItem) {
    setSelectedFood(food.name);
    setName(food.name);
    setCalories(food.calories);
    setProtein(food.protein_g);
    setCarbs(food.carbs_g);
    setFat(food.fat_g);
    if (food.tags.includes(slot)) return;
    const preferred = food.tags.find((t): t is MealSlot =>
      SLOTS.includes(t as MealSlot),
    );
    if (preferred) setSlot(preferred);
  }

  async function logMeal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/meals", {
        method: "POST",
        body: JSON.stringify({
          entry_date: localTodayISO(),
          meal_slot: slot,
          name,
          calories,
          protein_g: protein,
          carbs_g: carbs,
          fat_g: fat,
        }),
      });
      setToast(`Logged ${name}`);
      setName("");
      setCalories(0);
      setProtein(0);
      setCarbs(0);
      setFat(0);
      setSelectedFood(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log meal");
    } finally {
      setBusy(false);
    }
  }

  async function applyPlan(planId: string) {
    setBusy(true);
    try {
      const result = await api<{ created: number }>("/api/plans", {
        method: "POST",
        body: JSON.stringify({
          action: "apply",
          plan_id: planId,
          entry_date: localTodayISO(),
        }),
      });
      setToast(`Applied plan · ${result.created} meals added`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not apply plan");
    } finally {
      setBusy(false);
    }
  }

  async function removeMeal(id: string) {
    setBusy(true);
    try {
      await api(`/api/meals?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!bundle && !error) {
    return <div className="loading">Loading meal desk…</div>;
  }

  if (error && !bundle) {
    return (
      <div className="loading">
        <div className="panel">
          <h3>Meals unavailable</h3>
          <p className="muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!bundle) return null;

  return (
    <>
      <section className="section" style={{ marginTop: "0.5rem" }}>
        <div className="section-head">
          <div>
            <h2>Meal desk</h2>
            <p>
              Log foods or apply a plan for {formatDateLabel(bundle.date)}.
            </p>
          </div>
        </div>
        <MacroMeters totals={bundle.totals} goals={bundle.goals} label="Running totals" />
      </section>

      <section className="section">
        <div className="grid-2">
          <form className="panel" onSubmit={(e) => void logMeal(e)}>
            <h3>Log food</h3>
            <p className="muted" style={{ marginTop: 0 }}>
              Pick from the catalog or enter macros manually.
            </p>
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="food-search">Find food</label>
                <input
                  id="food-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="chicken, yogurt, snack…"
                />
              </div>
              <div className="field full">
                <div className="food-picker">
                  {filteredFoods.map((food) => (
                    <button
                      type="button"
                      key={food.name}
                      className={`food-option${selectedFood === food.name ? " selected" : ""}`}
                      onClick={() => pickFood(food)}
                    >
                      <strong>{food.name}</strong>
                      <div className="macros-inline">
                        <span>{food.calories} kcal</span>
                        <span>P {food.protein_g}g</span>
                        <span>C {food.carbs_g}g</span>
                        <span>F {food.fat_g}g</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label htmlFor="slot">Meal</label>
                <select
                  id="slot"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value as MealSlot)}
                >
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cal">Calories</label>
                <input
                  id="cal"
                  type="number"
                  min={0}
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="pro">Protein (g)</label>
                <input
                  id="pro"
                  type="number"
                  min={0}
                  step="0.1"
                  value={protein}
                  onChange={(e) => setProtein(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="carb">Carbs (g)</label>
                <input
                  id="carb"
                  type="number"
                  min={0}
                  step="0.1"
                  value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="fat">Fat (g)</label>
                <input
                  id="fat"
                  type="number"
                  min={0}
                  step="0.1"
                  value={fat}
                  onChange={(e) => setFat(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="cta-row" style={{ marginTop: "1rem" }}>
              <button className="btn" disabled={busy || !name.trim()}>
                Add to today
              </button>
            </div>
          </form>

          <div className="panel">
            <h3>Meal plans</h3>
            <p className="muted" style={{ marginTop: 0 }}>
              One tap fills today with a full day of meals.
            </p>
            <div className="list">
              {plans.map((plan) => {
                const totals = plan.items.reduce(
                  (acc, item) => ({
                    calories: acc.calories + item.calories,
                    protein_g: acc.protein_g + item.protein_g,
                  }),
                  { calories: 0, protein_g: 0 },
                );
                return (
                  <div className="row" key={plan.id} style={{ alignItems: "flex-start" }}>
                    <div className="row-main">
                      <strong>{plan.name}</strong>
                      <span>{plan.description}</span>
                      <div className="macros-inline">
                        <span>{plan.items.length} items</span>
                        <span>{totals.calories} kcal</span>
                        <span>{Math.round(totals.protein_g)}g protein</span>
                      </div>
                      <div className="list" style={{ marginTop: "0.55rem" }}>
                        {plan.items.map((item) => (
                          <div key={item.id} className="chip">
                            {item.meal_slot}: {item.name}
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      className="btn"
                      disabled={busy}
                      onClick={() => void applyPlan(plan.id)}
                    >
                      Apply
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Today&apos;s entries</h2>
            <p>Edit by removing and re-logging.</p>
          </div>
        </div>
        {bundle.meals.length === 0 ? (
          <div className="empty">No meals logged yet.</div>
        ) : (
          <div className="list">
            {bundle.meals.map((meal) => (
              <div className="row" key={meal.id}>
                <div className="row-main">
                  <strong>{meal.name}</strong>
                  <span style={{ textTransform: "capitalize" }}>{meal.meal_slot}</span>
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
      </section>

      {toast ? <div className="toast">{toast}</div> : null}
    </>
  );
}
