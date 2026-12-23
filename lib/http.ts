import { ValidationError } from "./validation";
export function apiError(error: unknown) {
  if (error instanceof ValidationError) return Response.json({ error: error.message, fields: error.fields }, { status: 400 });
  if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  console.error("Queue API error:", error);
  return Response.json({ error: "Unable to complete the operation. Please try again." }, { status: 500 });
}
