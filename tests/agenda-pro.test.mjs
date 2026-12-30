import test from "node:test";
import assert from "node:assert/strict";
import { buildRecurringSlots } from "../lib/agenda-schedule.ts";
import { formatNotulenRapat } from "../lib/utils.ts";
import { isNotulenHtmlEmpty, sanitizeNotulenHtml } from "../lib/rich-text.ts";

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

test("formatNotulenRapat breaks numbered and lettered points into lines", () => {
  assert.equal(
    formatNotulenRapat("Pembahasan: 1. Kurikulum 2. Anggaran 3. Jadwal"),
    "Pembahasan:\n1. Kurikulum\n2. Anggaran\n3. Jadwal"
  );
  assert.equal(
    formatNotulenRapat("a. Poin A b. Poin B c. Poin C"),
    "a. Poin A\nb. Poin B\nc. Poin C"
  );
  assert.equal(
    formatNotulenRapat("A. Pendahuluan B. Isi C. Penutup"),
    "A. Pendahuluan\nB. Isi\nC. Penutup"
  );
  assert.equal(
    formatNotulenRapat("1.Satu 2.Dua 3.Tiga"),
    "1. Satu\n2. Dua\n3. Tiga"
  );
  assert.equal(
    formatNotulenRapat("Anggaran Rp 1.500.000 dan nilai 3.5 pukul 08.00 s.d. 10.00"),
    "Anggaran Rp 1.500.000 dan nilai 3.5 pukul 08.00 s.d. 10.00"
  );
});

test("sanitizeNotulenHtml keeps safe formatting and strips scripts/events", () => {
  const dirty =
    '<p style="text-align: justify; color: red" onclick="alert(1)"><b>Hasil</b> <i>Rapat</i><script>alert(1)</script></p><ol><li>Poin 1</li></ol>';
  const clean = sanitizeNotulenHtml(dirty);
  assert.equal(
    clean,
    '<p style="text-align: justify"><b>Hasil</b> <i>Rapat</i></p><ol><li>Poin 1</li></ol>'
  );
  assert.equal(isNotulenHtmlEmpty("<p><br /></p>"), true);
  assert.equal(isNotulenHtmlEmpty(clean), false);
});
