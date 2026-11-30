import { requireViewer, json } from "@/lib/auth";
import { FOOD_CATALOG } from "@/lib/foods";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const foods = q
    ? FOOD_CATALOG.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.tags.some((t) => t.includes(q)),
      )
    : FOOD_CATALOG;

  return json({ foods });
}
