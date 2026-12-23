import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import seed from "../seed.json";
import { assignRequests } from "./assignment";
import { validateRequest } from "./validation";
import type { Agent, OpsRequest, QueueState } from "./types";

export class QueueStore {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, skills TEXT NOT NULL,
        capacityPoints INTEGER NOT NULL CHECK(capacityPoints >= 0)
      );
      CREATE TABLE IF NOT EXISTS requests (
        id TEXT PRIMARY KEY, title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 120),
        priority INTEGER NOT NULL CHECK(priority IN (1,2,3)), createdAt TEXT NOT NULL,
        skill TEXT NOT NULL CHECK(skill IN ('api','ui','data','security')),
        effortPoints INTEGER NOT NULL CHECK(effortPoints BETWEEN 1 AND 5),
        assignedAgentId TEXT REFERENCES agents(id),
        unassignedReason TEXT CHECK(unassignedReason IN ('no_matching_skill','no_capacity')),
        CHECK(assignedAgentId IS NULL OR unassignedReason IS NULL)
      );
    `);
    this.transaction(() => {
      if (!this.db.prepare("SELECT value FROM metadata WHERE key = 'seeded'").get()) {
        const agentStmt = this.db.prepare("INSERT INTO agents VALUES (?, ?, ?, ?)");
        for (const a of seed.agents) agentStmt.run(a.id, a.name, JSON.stringify(a.skills), a.capacityPoints);
        const requestStmt = this.db.prepare("INSERT INTO requests VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)");
        for (const r of seed.requests) requestStmt.run(r.id, r.title, r.priority, r.createdAt, r.skill, r.effortPoints);
        this.db.prepare("INSERT INTO metadata VALUES ('seeded', '1')").run();
      }
    });
  }
  private transaction<T>(action: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = action();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  snapshot(): QueueState {
    const rows = this.db.prepare("SELECT * FROM agents ORDER BY id").all();
    const agents = rows.map(row => ({ ...row, skills: JSON.parse(row.skills as string) })) as unknown as Agent[];
    const requests = this.db.prepare("SELECT * FROM requests ORDER BY priority, createdAt, id").all() as unknown as OpsRequest[];
    return { agents, requests };
  }
  create(input: unknown): OpsRequest {
    const value = validateRequest(input);
    const request = { ...value, id: `R-${randomUUID()}`, createdAt: new Date().toISOString(), assignedAgentId: null, unassignedReason: null };
    this.db.prepare("INSERT INTO requests VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)")
      .run(request.id, request.title, request.priority, request.createdAt, request.skill, request.effortPoints);
    return request;
  }
  assign() {
    return this.transaction(() => {
      const { agents, requests } = this.snapshot();
      const result = assignRequests(agents, requests);
      const update = this.db.prepare("UPDATE requests SET assignedAgentId = ?, unassignedReason = ? WHERE id = ? AND assignedAgentId IS NULL");
      for (const request of result.requests) update.run(request.assignedAgentId, request.unassignedReason, request.id);
      return result;
    });
  }
  close() { this.db.close(); }
}

const globalStore = globalThis as typeof globalThis & { queueStore?: QueueStore };
export function getStore() {
  return globalStore.queueStore ??= new QueueStore(process.env.QUICKOPS_DB_PATH || join(process.cwd(), "data", "quickops.sqlite"));
}
