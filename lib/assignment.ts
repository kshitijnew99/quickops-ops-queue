import type { Agent, OpsRequest } from "./types";

const compareId = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
export const compareRequests = (a: OpsRequest, b: OpsRequest) =>
  a.priority - b.priority || Date.parse(a.createdAt) - Date.parse(b.createdAt) || compareId(a.id, b.id);

/** Pure operation: clone input, preserve assignments, and consume remaining capacity. */
export function assignRequests(agents: Agent[], input: OpsRequest[]) {
  const requests = input.map(request => ({ ...request }));
  const remaining = new Map(agents.map(agent => [agent.id, agent.capacityPoints]));
  for (const request of requests) {
    if (request.assignedAgentId) {
      const id = request.assignedAgentId;
      remaining.set(id, (remaining.get(id) ?? 0) - request.effortPoints);
    }
  }
  let assignedCount = 0;
  for (const request of requests.filter(r => !r.assignedAgentId).sort(compareRequests)) {
    const matching = agents.filter(agent => agent.skills.includes(request.skill));
    const eligible = matching.filter(agent => remaining.get(agent.id)! >= request.effortPoints)
      .sort((a, b) => remaining.get(b.id)! - remaining.get(a.id)! || compareId(a.id, b.id));
    const chosen = eligible[0];
    if (chosen) {
      request.assignedAgentId = chosen.id;
      request.unassignedReason = null;
      remaining.set(chosen.id, remaining.get(chosen.id)! - request.effortPoints);
      assignedCount++;
    } else {
      request.unassignedReason = matching.length ? "no_capacity" : "no_matching_skill";
    }
  }
  const unassigned = requests.filter(r => !r.assignedAgentId).sort(compareRequests)
    .map(r => ({ id: r.id, reason: r.unassignedReason! }));
  return { requests, assignedCount, unassignedIds: unassigned.map(r => r.id), unassigned };
}
