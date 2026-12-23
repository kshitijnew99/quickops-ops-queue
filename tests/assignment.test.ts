import { test } from "node:test";
import assert from "node:assert/strict";
import { assignRequests } from "../lib/assignment";
import type { Agent, OpsRequest } from "../lib/types";
import seed from "../seed.json";

const agent = (id = "A1", capacityPoints = 4, skills = ["api"]): Agent => ({ id, name: id, capacityPoints, skills });
const request = (overrides: Partial<OpsRequest> = {}): OpsRequest => ({ id: "R1", title: "Test request", priority: 1, createdAt: "2026-11-10T09:00:00Z", skill: "api", effortPoints: 2, assignedAgentId: null, unassignedReason: null, ...overrides });

test("records a skill mismatch separately from insufficient capacity", () => {
  const result = assignRequests([agent()], [request({ skill: "security" }), request({ id: "R2", effortPoints: 5 })]);
  assert.deepEqual(result.unassigned, [{ id: "R1", reason: "no_matching_skill" }, { id: "R2", reason: "no_capacity" }]);
  assert.equal(result.assignedCount, 0);
});
test("chooses most remaining capacity and lowest ID on a tie, independent of agent input order", () => {
  assert.equal(assignRequests([agent("A1", 3), agent("A2", 5)], [request()]).requests[0].assignedAgentId, "A2");
  assert.equal(assignRequests([agent("A2"), agent("A1")], [request()]).requests[0].assignedAgentId, "A1");
});
test("processes priority, creation time, then request ID before consuming capacity", () => {
  const inputs = [request({ id: "R0", priority: 2 }), request({ id: "R3", createdAt: "2026-11-11T09:00:00Z" }), request({ id: "R2" }), request({ id: "R1" })];
  const result = assignRequests([agent("A1", 2)], inputs);
  assert.deepEqual(result.requests.filter(r => r.assignedAgentId).map(r => r.id), ["R1"]);
});
test("retains existing assignments and deducts their effort", () => {
  const result = assignRequests([agent("A1", 4), agent("A2", 1)], [request({ assignedAgentId: "A1", effortPoints: 3 }), request({ id: "R2" })]);
  assert.equal(result.requests[0].assignedAgentId, "A1");
  assert.equal(result.requests[1].unassignedReason, "no_capacity");
  assert.equal(result.assignedCount, 0);
});
test("uses exact remaining capacity and does not mutate its input", () => {
  const inputs = [request({ effortPoints: 4 })];
  const before = structuredClone(inputs);
  assert.equal(assignRequests([agent()], inputs).assignedCount, 1);
  assert.deepEqual(inputs, before);
});
test("seed produces the expected assignments and an identical state on rerun", () => {
  const inputs = seed.requests.map(r => ({ ...r, assignedAgentId: null, unassignedReason: null }));
  const first = assignRequests(seed.agents, inputs);
  assert.equal(first.assignedCount, 6);
  assert.deepEqual(Object.fromEntries(first.requests.map(r => [r.id, r.assignedAgentId ?? r.unassignedReason])), {
    R101: "A2", R102: "A1", R103: "A3", R104: "A2", R105: "no_matching_skill", R106: "no_capacity", R107: "A1", R108: "no_capacity", R109: "A2",
  });
  const second = assignRequests(seed.agents, first.requests);
  assert.equal(second.assignedCount, 0);
  assert.deepEqual(second.requests, first.requests);
  for (const a of seed.agents) assert.ok(first.requests.filter(r => r.assignedAgentId === a.id).reduce((sum, r) => sum + r.effortPoints, 0) <= a.capacityPoints);
});
test("new requests can be assigned without moving previously assigned work", () => {
  const first = assignRequests([agent()], [request()]);
  const second = assignRequests([agent()], [...first.requests, request({ id: "R2" })]);
  assert.equal(second.assignedCount, 1);
  assert.equal(second.requests[0].assignedAgentId, first.requests[0].assignedAgentId);
});
