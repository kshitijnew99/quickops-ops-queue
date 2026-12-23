import { getStore } from "@/lib/store";
import { apiError } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET() {
  try { return Response.json(getStore().snapshot()); } catch (error) { return apiError(error); }
}
