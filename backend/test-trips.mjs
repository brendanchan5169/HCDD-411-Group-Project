// Run only against a development server/database. A fresh test record is used.
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3000/trips";
async function request(path, method, body, expected) {
  const response = await fetch(base + path, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const text = await response.text();
  assert.equal(response.status, expected, text);
  return text ? JSON.parse(text) : null;
}
let id;
try {
  const trip = { name: `CRUD test ${Date.now()}`, destination: "Test destination", startDate: "2027-03-12", endDate: "2027-03-14", budget: 500 };
  const created = await request("", "POST", trip, 201);
  id = created._id;
  assert.ok(Number.isInteger(id));
  assert.ok((await request("", "GET", null, 200)).some(t => t._id === id));
  assert.equal((await request(`/${id}`, "GET", null, 200)).name, trip.name);
  const updated = await request(`/${id}`, "PATCH", { budget: 650.50 }, 200);
  assert.deepEqual(updated, { ...trip, _id: id, budget: 650.50 });
  assert.deepEqual(await request(`/${id}`, "GET", null, 200), updated);
  await request(`/${id}`, "PATCH", { endDate: "2027-03-01" }, 400);
  await request(`/${id}`, "PATCH", { _id: 999 }, 400);
  await request(`/${id}`, "PATCH", {}, 400);
  await request(`/${id}`, "DELETE", null, 204);
  await request(`/${id}`, "GET", null, 404);
  id = undefined;
  console.log("Trip CRUD test passed.");
} finally {
  if (id !== undefined) {
    try { await fetch(`${base}/${id}`, { method: "DELETE" }); }
    catch { console.error(`Cleanup failed; check test trip ${id}.`); }
  }
}