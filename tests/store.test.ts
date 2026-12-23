import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { QueueStore } from "../lib/store";

test("seeds once and preserves created requests and assignments after reopening", () => {
  const dir = mkdtempSync(join(tmpdir(), "quickops-test-"));
  const path = join(dir, "queue.sqlite");
  let store: QueueStore | undefined;
  try {
    store = new QueueStore(path);
    assert.equal(store.snapshot().agents.length, 3);
    assert.equal(store.snapshot().requests.length, 9);
    const created = store.create({ title: "New task", priority: 1, skill: "ui", effortPoints: 1, id: "FAKE", createdAt: "FAKE", assignedAgentId: "A1" });
    assert.notEqual(created.id, "FAKE");
    assert.ok(Number.isFinite(Date.parse(created.createdAt)));
    assert.equal(created.assignedAgentId, null);
    store.assign();
    const before = store.snapshot();
    store.close();
    store = new QueueStore(path);
    assert.deepEqual(store.snapshot(), before);
    assert.equal(store.assign().assignedCount, 0);
    assert.deepEqual(store.snapshot(), before);
    assert.equal(store.snapshot().requests.length, 10);
  } finally { store?.close(); rmSync(dir, { recursive: true, force: true }); }
});
test("invalid requests leave the database unchanged", () => {
  const store = new QueueStore(":memory:");
  try {
    const before = store.snapshot();
    assert.throws(() => store.create({ title: "x" }));
    assert.deepEqual(store.snapshot(), before);
  } finally { store.close(); }
});
