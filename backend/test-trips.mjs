// Run only against a development server/database. A fresh test record is used.
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3000/trips";
const api = "http://127.0.0.1:3000";
async function request(path, method, body, expected) {
  const response = await fetch(base + path, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const text = await response.text();
  assert.equal(response.status, expected, text);
  return text ? JSON.parse(text) : null;
}
async function requestResource(path, method, body, expected) {
  const response = await fetch(api + path, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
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

  const activity = await requestResource("/activities", "POST", {
    tripId: id, name: "Test activity", date: "2027-03-13", time: "10:30",
    location: "Test location", description: "Test description"
  }, 201);
  assert.deepEqual((await requestResource(`/activities?tripId=${id}`, "GET", null, 200))[0], activity);
  const updatedActivity = await requestResource(`/activities/${activity._id}?tripId=${id}`, "PATCH",
    { name: "Updated activity", description: "Updated description" }, 200);
  assert.equal(updatedActivity.name, "Updated activity");
  assert.equal(updatedActivity.description, "Updated description");
  await requestResource(`/activities/${activity._id}?tripId=${id}`, "DELETE", null, 204);
  assert.deepEqual(await requestResource(`/activities?tripId=${id}`, "GET", null, 200), []);

  const member = await requestResource("/members", "POST",
    { tripId: id, name: "Test member", email: "test@example.com" }, 201);
  assert.deepEqual(await requestResource(`/members?tripId=${id}`, "GET", null, 200), [member]);
  const updatedMember = await requestResource(`/members/${member._id}?tripId=${id}`, "PATCH",
    { name: "Updated member", email: "updated@example.com" }, 200);
  assert.equal(updatedMember.name, "Updated member");
  assert.equal(updatedMember.email, "updated@example.com");
  await requestResource(`/members/${member._id}?tripId=${id}`, "DELETE", null, 204);
  assert.deepEqual(await requestResource(`/members?tripId=${id}`, "GET", null, 200), []);

  await request(`/${id}`, "DELETE", null, 204);
  await request(`/${id}`, "GET", null, 404);
  id = undefined;
  console.log("Trip, activity, and member CRUD tests passed.");
} finally {
  if (id !== undefined) {
    try { await fetch(`${base}/${id}`, { method: "DELETE" }); }
    catch { console.error(`Cleanup failed; check test trip ${id}.`); }
  }
}