import test from "node:test";
import assert from "node:assert/strict";
import { buildRecurringSlots } from "../lib/agenda-schedule.ts";

test("buildRecurringSlots returns 1 slot for none", () => {
  const slots = buildRecurringSlots(
    "2026-12-20T01:30:00.000Z",
    "2026-12-20T03:00:00.000Z",
    "none"
  );
  assert.equal(slots.length, 1);
  assert.equal(slots[0].tanggal_mulai, "2026-12-20T01:30:00.000Z");
  assert.equal(slots[0].tanggal_selesai, "2026-12-20T03:00:00.000Z");
});

test("buildRecurringSlots returns 4 weekly slots spaced 7 days apart", () => {
  const slots = buildRecurringSlots(
    "2026-12-01T02:00:00.000Z",
    "2026-12-01T04:00:00.000Z",
    "weekly_4"
  );
  assert.equal(slots.length, 4);
  assert.equal(slots[1].tanggal_mulai, "2026-12-08T02:00:00.000Z");
  assert.equal(slots[3].tanggal_mulai, "2026-12-22T02:00:00.000Z");
});

test("buildRecurringSlots returns 3 monthly slots", () => {
  const slots = buildRecurringSlots(
    "2026-12-05T02:00:00.000Z",
    "2026-12-05T03:00:00.000Z",
    "monthly_3"
  );
  assert.equal(slots.length, 3);
  assert.equal(slots[1].tanggal_mulai, "2027-01-05T02:00:00.000Z");
  assert.equal(slots[2].tanggal_mulai, "2027-02-05T02:00:00.000Z");
});
