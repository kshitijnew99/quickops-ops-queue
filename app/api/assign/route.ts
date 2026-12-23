import { getStore } from "@/lib/store";
import { apiError } from "@/lib/http";
export const runtime = "nodejs";
export function POST() {
  try {
    const { assignedCount, unassignedIds, unassigned } = getStore().assign();
    return Response.json({ assignedCount, unassignedIds, unassigned });
  } catch (error) { return apiError(error); }
}
