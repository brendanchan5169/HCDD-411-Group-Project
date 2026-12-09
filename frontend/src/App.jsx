import React, { useState, useEffect } from "react";

const emptyTrip = { name: "", destination: "", startDate: "", endDate: "", budget: "" };
const money = value => Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
const displayDate = value => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  return match ? `${Number(match[2])}/${Number(match[3])}/${match[1].slice(-2)}` : value;
};

// All requests go through Vite to the Express server.
async function requestTrip(path, method = "GET", body) {
  const response = await fetch(path, {
    method,
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {})
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function TripList({ trips, selectedId, onSelect }) {
  return <ul className="trip-list">
    {trips.map(trip => <li key={trip._id}>
      <button className={selectedId === trip._id ? "trip active" : "trip"}
        aria-pressed={selectedId === trip._id} onClick={() => onSelect(trip._id)}>
        <strong>{trip.name}</strong><span>{trip.destination}</span>
        <small>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</small>
      </button>
    </li>)}
  </ul>;
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${month}-${day}-${year}`;
}

function TripForm({ trip, onSave, onCancel, saving }) {
  const [form, setForm] = useState(trip ? { name: trip.name, destination: trip.destination,
    startDate: trip.startDate, endDate: trip.endDate, budget: String(trip.budget) } : { ...emptyTrip });
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }
  function submit(event) {
    event.preventDefault();
    const values = { ...form, budget: Number(form.budget) };
    // For edits, send only fields that have actually changed.
    const changes = trip ? Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== trip[key])) : values;
    onSave(changes);
  }
  return <form onSubmit={submit} className="trip-form">
    <h2>{trip ? "Edit trip" : "Plan a new trip"}</h2>
    <label>Trip name<input name="name" value={form.name} onChange={change} required /></label>
    <label>Destination<input name="destination" value={form.destination} onChange={change} required /></label>
    <div className="fields">
      <label>Start date<input type="date" name="startDate" value={form.startDate} onChange={change} required /></label>
      <label>End date<input type="date" name="endDate" min={form.startDate} value={form.endDate} onChange={change} required /></label>
    </div>
    <label>Budget (USD)<input type="number" name="budget" min="0" step="0.01" value={form.budget} onChange={change} required /></label>
    <div className="actions"><button disabled={saving}>{saving ? "Saving…" : "Save trip"}</button><button type="button" className="secondary" onClick={onCancel} disabled={saving}>Cancel</button></div>
  </form>;
}

function ActivityForm({ activity, onSave, onDelete, onCancel, saving }) {
  const [form, setForm] = useState({
    name: activity?.name || "",
    date: activity?.date || "",
    time: activity?.time || "",
    location: activity?.location || "",
    description: activity?.description || ""
  });
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }
  function submit(event) {
    event.preventDefault();
    onSave(form);
  }
  return <form className="entity-form" onSubmit={submit}>
    <h3>{activity?._id ? "Edit activity" : "Add activity"}</h3>
    <label>Activity name<input name="name" value={form.name} onChange={change} required /></label>
    <label>Date<input type="date" name="date" value={form.date} onChange={change} required /></label>
    <label>Time<input name="time" value={form.time} onChange={change} placeholder="e.g. 10:00 AM" /></label>
    <label>Location<input name="location" value={form.location} onChange={change} /></label>
    <label>Description<textarea name="description" rows="2" value={form.description} onChange={change} /></label>
    <div className="actions"><button disabled={saving}>{saving ? "Saving…" : "Save activity"}</button><button type="button" className="secondary" onClick={onCancel} disabled={saving}>Cancel</button>
      {activity?._id && <button type="button" className="danger" onClick={onDelete} disabled={saving}>Delete activity</button>}
    </div>
  </form>;
}

function MemberForm({ member, onSave, onDelete, onCancel, saving }) {
  const [form, setForm] = useState({ name: member?.name || "", email: member?.email || "" });
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }
  function submit(event) {
    event.preventDefault();
    onSave(form);
  }
  return <form className="entity-form" onSubmit={submit}>
    <h3>{member?._id ? "Edit member" : "Add member"}</h3>
    <label>Name<input name="name" value={form.name} onChange={change} required /></label>
    <label>Email<input type="email" name="email" value={form.email} onChange={change} /></label>
    <div className="actions"><button disabled={saving}>{saving ? "Saving…" : "Save member"}</button><button type="button" className="secondary" onClick={onCancel} disabled={saving}>Cancel</button>
      {member?._id && <button type="button" className="danger" onClick={onDelete} disabled={saving}>Delete member</button>}
    </div>
  </form>;
}

function TripDetails({ trip, onEdit, onDelete, busy }) {
  return <>
    <div className="eyebrow">TRIP OVERVIEW</div>
    <h1>{trip.name}</h1><p className="destination">{trip.destination}</p>
    <div className="stats"><div><small>Travel dates</small>
    <strong>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</strong></div><div>
    <small>Planned budget</small>
    <strong>{money(trip.budget)}</strong></div></div>
    <div className="actions"><button onClick={onEdit} disabled={busy}>Edit trip</button><button className="danger" onClick={onDelete} disabled={busy}>Delete trip</button></div>
    <h2 className="workspace-title">Trip workspace</h2>
    <div className="workspace">{[ ["Itinerary", "Plan activities and organize your schedule."], ["Members", "Keep track of your travel group."], ["Messages", "Coordinate plans with your group."] ].map(([title, description]) => <article key={title}><h3>{title}</h3><p>{description}</p><small>Coming in the next development stage</small></article>)}</div>
  </>;
}

function App() {
  const [trips, setTrips] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState("view");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const selected = trips.find(trip => trip._id === selectedId);

  async function loadTrips() {
    setLoading(true); setError("");
    try {
      const data = await requestTrip("/trips");
      setTrips(data);
      setSelectedId(id => data.some(trip => trip._id === id) ? id : (data[0]?._id ?? null));
    } catch (error) { setError(error.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadTrips(); }, []);

  async function saveTrip(values) {
    if (mode === "edit" && Object.keys(values).length === 0) { setMode("view"); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const editing = mode === "edit";
      const saved = await requestTrip(editing ? `/trips/${selectedId}` : "/trips", editing ? "PATCH" : "POST", values);
      setTrips(old => editing ? old.map(trip => trip._id === saved._id ? saved : trip) : [...old, saved]);
      setSelectedId(saved._id); setMode("view"); setMessage(editing ? "Trip updated." : "Trip created.");
    } catch (error) { setError(error.message); }
    finally { setSaving(false); }
  }
  async function removeTrip() {
    if (!window.confirm(`Delete ${selected.name} and all its related activities, members and messages?`)) return;
    setSaving(true); setError(""); setMessage("");
    try {
      await requestTrip(`/trips/${selectedId}`, "DELETE");
      const remaining = trips.filter(trip => trip._id !== selectedId);
      setTrips(remaining); setSelectedId(remaining[0]?._id ?? null); setMessage("Trip deleted.");
    } catch (error) { setError(error.message); }
    finally { setSaving(false); }
  }
  function selectTrip(id) { if (saving) return; setSelectedId(id); setMode("view"); setError(""); setMessage(""); }
  return <>
    <header><div className="brand">Trip Troop <span> / GROUP TRAVEL PLANNER</span></div></header>
    <main className="dashboard">
      <aside><div className="sidebar-heading"><h2>My trips</h2><span>{trips.length}</span></div>
        <button className="wide" disabled={saving || loading} onClick={() => { setMode("create"); setError(""); setMessage(""); }}>+ Create trip</button>
        <TripList trips={trips} selectedId={selectedId} onSelect={selectTrip} />
        <button className="secondary wide" disabled={loading || saving || mode !== "view"} onClick={loadTrips}>{loading ? "Loading…" : "Refresh trips"}</button>
      </aside>
      <section className="content">
        {error && <p role="alert" className="notice error">{error}</p>}
        {message && <p role="status" className="notice">{message}</p>}
        {mode !== "view" ? <TripForm key={`${mode}-${selectedId}`} trip={mode === "edit" ? selected : null} onSave={saveTrip} onCancel={() => { setMode("view"); setError(""); }} saving={saving} /> : selected ? <TripDetails trip={selected} onEdit={() => setMode("edit")} onDelete={removeTrip} busy={saving || loading} /> : <div className="empty"><h1>{loading ? "Loading trips…" : "Your next adventure starts here"}</h1><p>{error ? "Check the server connection and refresh." : "Create a trip to start planning with your group."}</p></div>}
      </section>
    </main>
  </>;
}
export default App;