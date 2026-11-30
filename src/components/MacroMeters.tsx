import type { MacroGoals } from "@/lib/types";

type Totals = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

function pct(current: number, goal: number) {
  if (goal <= 0) return 0;
  return Math.min(100, Math.round((current / goal) * 100));
}

export function MacroMeters({
  totals,
  goals,
  label,
}: {
  totals: Totals;
  goals: MacroGoals;
  label?: string;
}) {
  const items = [
    {
      key: "cal",
      title: "Calories",
      current: Math.round(totals.calories),
      goal: goals.calories,
      unit: "kcal",
      className: "cal",
    },
    {
      key: "pro",
      title: "Protein",
      current: Math.round(totals.protein_g),
      goal: goals.protein_g,
      unit: "g",
      className: "pro",
    },
    {
      key: "carb",
      title: "Carbs",
      current: Math.round(totals.carbs_g),
      goal: goals.carbs_g,
      unit: "g",
      className: "carb",
    },
    {
      key: "fat",
      title: "Fat",
      current: Math.round(totals.fat_g),
      goal: goals.fat_g,
      unit: "g",
      className: "fat",
    },
  ];

  return (
    <div className="macro-stage">
      <div className="stage-label">
        <strong>{label || "Today's macros"}</strong>
        <span>
          {Math.round(totals.calories)} / {goals.calories} kcal
        </span>
      </div>
      <div className="rings">
        {items.map((item) => {
          const progress = pct(item.current, item.goal);
          return (
            <div className="ring" key={item.key}>
              <div className="ring-top">
                <span>{item.title}</span>
                <span>{progress}%</span>
              </div>
              <div className="ring-value">
                {item.current}
                <span style={{ fontSize: "0.75rem", marginLeft: 4 }}>
                  / {item.goal}
                  {item.unit}
                </span>
              </div>
              <div className={`meter ${item.className}`}>
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
