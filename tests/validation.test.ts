import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRequest, ValidationError } from "../lib/validation";
const valid = { title: "Fix API", priority: 1, skill: "api", effortPoints: 2 };
test("accepts boundaries and trims titles", () => {
  assert.equal(validateRequest({ ...valid, title: "  abc  ", effortPoints: 1 }).title, "abc");
  assert.equal(validateRequest({ ...valid, title: "a".repeat(120), effortPoints: 5, skill: "security", priority: 3 }).effortPoints, 5);
});
for (const [field, values] of Object.entries({ title: ["", "  a  ", "a".repeat(121), 42, null], priority: [0, 4, 1.5, "1", null], skill: ["unknown", "API", null], effortPoints: [0, 6, 2.5, "2", null] })) {
  test(`rejects invalid ${field}`, () => {
    for (const value of values) assert.throws(() => validateRequest({ ...valid, [field]: value }), (error: unknown) => error instanceof ValidationError && !!error.fields[field]);
  });
}
test("rejects non-object JSON and missing fields", () => {
  for (const value of [null, [], "text", 1, {}]) assert.throws(() => validateRequest(value), ValidationError);
});
