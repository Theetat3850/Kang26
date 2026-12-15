import test from "node:test";
import assert from "node:assert/strict";
import { isValidDepartmentRole } from "../src/utils/departmentRole.js";

test("allows configured IT roles", () => {
  assert.equal(isValidDepartmentRole("it", "admin"), true);
  assert.equal(isValidDepartmentRole("it", "manager"), true);
  assert.equal(isValidDepartmentRole("it", "user"), true);
});

test("allows configured engineer roles", () => {
  assert.equal(isValidDepartmentRole("engineer", "engineer"), true);
  assert.equal(isValidDepartmentRole("engineer", "manager"), true);
  assert.equal(isValidDepartmentRole("engineer", "user"), true);
});

test("rejects unknown department-role combinations", () => {
  assert.equal(isValidDepartmentRole("engineer", "admin"), false);
  assert.equal(isValidDepartmentRole("it", "engineer"), false);
  assert.equal(isValidDepartmentRole("unknown", "admin"), false);
});
