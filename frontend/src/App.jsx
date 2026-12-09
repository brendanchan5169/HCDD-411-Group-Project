import React, { useState, useEffect } from "react";
import TripWorkspace from "./TripWorkspace.jsx";
import Icon from "./Icons.jsx";

const emptyTrip = { name: "", destination: "", startDate: "", endDate: "", budget: "" };
const money = value => Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });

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
        <strong>{trip.name}<Icon name="chevron" /></strong><span>{trip.destination}</span>
        <small><Icon name="calendar" /> {formatRange(trip.startDate, trip.endDate)}</small>
      </button>
    </li>)}
  </ul>;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value + "T00:00:00Z");
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function formatRange(start, end) {
  if (!start || !end) return formatDate(start || end);
  const [sy, sm, sd] = start.split("-");
  const [ey, em, ed] = end.split("-");
  if (sy === ey && sm === em) {
    const month = new Date(start + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
    return start === end ? formatDate(start) : `${month} ${Number(sd)} – ${Number(ed)}, ${sy}`;
  }
  return `${formatDate(start)} – ${formatDate(end)}`;
}

function tripLength(trip) {
  const start = Date.parse(trip.startDate + "T00:00:00Z");
  const end = Date.parse(trip.endDate + "T00:00:00Z");
  const days = (end - start) / 86400000 + 1;
  return Number.isFinite(days) && days > 0 ? `${days} ${days === 1 ? "day" : "days"}` : "—";
}

function InfoCard({ icon, label, value }) {
  return <div className="info-card"><span className="info-icon"><Icon name={icon} /></span><div><small>{label}</small><strong>{value}</strong></div></div>;
}

function TripForm({ trip, onSave, onCancel, saving }) {
  const [form, setForm] = useState(trip ? { name: trip.name, destination: trip.destination,
    startDate: trip.startDate, endDate: trip.endDate, budget: String(trip.budget) } : { ...emptyTrip });
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });}
  function submit(event) {
    event.preventDefault();
    const values = { ...form, budget: Number(form.budget) };
    const changes = trip ? Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== trip[key])) : values;
    onSave(changes);}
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

function TripDetails({ trip, onEdit, onDelete, busy }) {
  return <>
    <div className="trip-overview">
      <div className="eyebrow">Trip overview</div>
      <div className="trip-heading">
        <h1>{trip.name}</h1>
        <div className="actions trip-heading-actions">
          <button className="secondary" onClick={onEdit} disabled={busy}><Icon name="edit" /> Edit</button>
          <button className="danger" onClick={onDelete} disabled={busy}><Icon name="trash" /> Delete</button>
        </div>
      </div>
      <p className="destination"><Icon name="map" /> {trip.destination}</p>
      <div className="stats">
        <InfoCard icon="calendar" label="Travel dates" value={formatRange(trip.startDate, trip.endDate)} />
        <InfoCard icon="wallet" label="Planned budget" value={money(trip.budget)} />
        <InfoCard icon="clock" label="Trip length" value={tripLength(trip)} />
      </div>
    </div>
    <TripWorkspace key={trip._id} tripId={trip._id} formatDate={formatDate} Icon={Icon} />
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
      setSelectedId(id => {
        if (data.some(trip => trip._id === id)) { return id; }
        if (data.length > 0) { return data[0]._id; }
        return null;}); } 
        catch (error) { setError(error.message); }
        finally { setLoading(false); }}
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
    setTrips(remaining);
    if (remaining.length > 0) {
      setSelectedId(remaining[0]._id);
    } else { setSelectedId(null); }
    setMessage("Trip deleted."); } 
    catch (error) { setError(error.message); }
    finally { setSaving(false); }
  }

  function selectTrip(id) { if (saving) return; setSelectedId(id); setMode("view"); setError(""); setMessage(""); }
  return <>
    <header><div className="brand"><span className="brand-icon"><Icon name="map" /></span>Trip Troop</div></header>
    <main className="dashboard">
      <aside><div className="sidebar-heading"><div><div className="eyebrow muted">Your collection</div><h2>My trips</h2></div><span className="trip-count">{trips.length}</span></div>
        <button className="wide" disabled={saving || loading} onClick={() => { setMode("create"); setError(""); setMessage(""); }}><Icon name="plus" /> Create a trip</button>
        <TripList trips={trips} selectedId={selectedId} onSelect={selectTrip} />
        <button className="secondary wide" disabled={loading || saving || mode !== "view"} onClick={loadTrips}><Icon name="refresh" /> {loading ? "Loading…" : "Refresh trips"}</button>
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