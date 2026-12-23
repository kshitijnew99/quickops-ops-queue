import { skills, type NewRequest } from "./types";

export class ValidationError extends Error {
  constructor(public fields: Record<string, string>) {
    super("Please correct the highlighted fields.");
  }
}
export function validateRequest(value: unknown): NewRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError({ body: "Request body must be a JSON object." });
  }
  const body = value as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 3 || title.length > 120) fields.title = "Use a title between 3 and 120 characters.";
  if (![1, 2, 3].includes(body.priority as number)) fields.priority = "Choose priority 1, 2, or 3.";
  if (!skills.includes(body.skill as NewRequest["skill"])) fields.skill = "Choose api, ui, data, or security.";
  if (!Number.isInteger(body.effortPoints) || Number(body.effortPoints) < 1 || Number(body.effortPoints) > 5) {
    fields.effortPoints = "Effort must be a whole number from 1 to 5.";
  }
  if (Object.keys(fields).length) throw new ValidationError(fields);
  return { title, priority: body.priority as number, skill: body.skill as NewRequest["skill"], effortPoints: body.effortPoints as number };
}
