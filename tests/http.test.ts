import { test } from "node:test";
import assert from "node:assert/strict";
import { apiError } from "../lib/http";
import { ValidationError } from "../lib/validation";
test("malformed JSON produces an actionable 400 response", async () => {
  const response = apiError(new SyntaxError("bad JSON"));
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Invalid JSON body." });
});
test("validation failures include field details", async () => {
  const response = apiError(new ValidationError({ title: "Too short" }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).fields.title, "Too short");
});
