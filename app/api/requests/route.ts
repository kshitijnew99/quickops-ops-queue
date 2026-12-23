import { getStore } from "@/lib/store";
import { apiError } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return Response.json({ error: "Use Content-Type: application/json." }, { status: 415 });
  }
  try { return Response.json(getStore().create(await request.json()), { status: 201 }); }
  catch (error) { return apiError(error); }
}
