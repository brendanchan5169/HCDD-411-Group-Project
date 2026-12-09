// Run against a development server and database only.
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3000/trips";
async function request(path, method, body, status) {
  const res = await fetch(base + path, { method, ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  const text = await res.text();
  assert.equal(res.status, status, `${method} ${path}: ${text}`);
  return text ? JSON.parse(text) : null;
}
const ids = [];
try {
  for (let i = 0; i < 2; i++) {
    const trip = await request("", "POST", { name: `Workspace test ${Date.now()}-${i}`, destination: "Test", startDate: "2027-03-12", endDate: "2027-03-14", budget: 500 }, 201);
    ids.push(trip._id);
  }
  const [id, other] = ids;
  const a = await request(`/${id}/activities`, "POST", { name: "Park", date: "2027-03-13", time: "10:00 AM", location: "Test" }, 201);
  const m = await request(`/${id}/members`, "POST", { name: "Alex", email: "alex@example.com" }, 201);
  const msg = await request(`/${id}/messages`, "POST", { senderId: m._id, message: "Hello" }, 201);
  assert.equal(msg.senderName, "Alex"); assert.ok(Number.isFinite(Date.parse(msg.timestamp)));
  await request(`/${other}/messages`, "POST", { senderId: m._id, message: "Wrong trip" }, 404);
  for (const [section, item, change] of [["activities", a, { time: "11:30 AM" }], ["members", m, { name: "Jordan" }], ["messages", msg, { message: "Updated" }]]) {
    const path = `/${id}/${section}`;
    assert.ok((await request(path, "GET", undefined, 200)).some(row => row._id === item._id));
    await request(`/${other}/${section}/${item._id}`, "PATCH", change, 404);
    await request(`/${other}/${section}/${item._id}`, "DELETE", undefined, 404);
    const updated = await request(`${path}/${item._id}`, "PATCH", change, 200);
    for (const [key, value] of Object.entries(change)) assert.equal(updated[key], value);
    for (const [key, value] of Object.entries(item)) if (!(key in change)) assert.deepEqual(updated[key], value);
    await request(`${path}/${item._id}`, "PATCH", { _id: 999 }, 400);
    await request(`${path}/${item._id}`, "DELETE", undefined, 204);
    assert.ok(!(await request(path, "GET", undefined, 200)).some(row => row._id === item._id));
    console.log(`PASS: ${section} CRUD, partial updates and trip isolation`);
  }
  console.log("All workspace tests passed.");
} catch (err) { console.error(err); process.exitCode = 1; }
finally { for (const id of ids) { try { await request(`/${id}`, "DELETE", undefined, 204); } catch (err) { console.error("Cleanup failed:", err.message); process.exitCode = 1; } } }