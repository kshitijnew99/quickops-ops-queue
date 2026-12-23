export const skills = ["api", "ui", "data", "security"] as const;
export type Skill = typeof skills[number];
export type Reason = "no_matching_skill" | "no_capacity";
export interface Agent {
  id: string;
  name: string;
  skills: string[];
  capacityPoints: number;
}
export interface OpsRequest {
  id: string;
  title: string;
  priority: number;
  createdAt: string;
  skill: string;
  effortPoints: number;
  assignedAgentId: string | null;
  unassignedReason: Reason | null;
}
export interface QueueState { agents: Agent[]; requests: OpsRequest[] }
export interface NewRequest { title: string; priority: number; skill: Skill; effortPoints: number }
