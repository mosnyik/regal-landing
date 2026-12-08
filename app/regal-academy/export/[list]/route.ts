import { isAdminSession } from "@/lib/admin-session";
import { toCsv } from "@/lib/csv";
import { readAll } from "@/lib/store";
import { unsubscribeUrl } from "@/lib/tokens";

/** CSV downloads for the /regal-academy dashboard (needs the admin sign-in cookie). */

export async function GET(_req: Request, ctx: RouteContext<"/regal-academy/export/[list]">) {
  if (!(await isAdminSession())) return new Response("Unauthorized", { status: 401 });

  const list = (await ctx.params).list;
  let rows: Record<string, unknown>[];
  if (list === "enrolled" || list === "unpaid") {
    const all = await readAll("enrollments");
    rows = all.filter((r) => Boolean(r.paidAt) === (list === "enrolled"));
  } else if (list === "waitlist") {
    rows = (await readAll("waitlist")).map((r) => ({ ...r, unsubscribeUrl: unsubscribeUrl(String(r.email)) }));
  } else {
    return new Response("Not found", { status: 404 });
  }

  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${list}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
