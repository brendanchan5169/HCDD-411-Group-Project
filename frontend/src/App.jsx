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
        <small>{displayDate(trip.startDate)} – {displayDate(trip.endDate)}</small>
      </button>
    </li>)}
  </ul>;
}

function PersonPlusIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.2a5.5 5.5 0 0 1 11 0V20M19 8v6m-3-3h6" />
  </svg>;
}

function PencilIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m14 5 5 5M4 20l4.2-.9L19 8.3 15.7 5 4.9 15.8 4 20Z" />
  </svg>;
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
    <div className="trip-heading">
      <div>
        <div className="eyebrow">TRIP OVERVIEW</div>
        <h1>{trip.name}</h1><p className="destination">{trip.destination}</p>
      </div>
      <div className="actions trip-actions"><button onClick={onEdit} disabled={busy}>Edit trip</button><button className="danger" onClick={onDelete} disabled={busy}>Delete trip</button></div>
    </div>
    <TripWorkspace trip={trip} />
  </>;
}

function TripWorkspace({ trip }) {
  const [activities, setActivities] = useState([]);
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [currentMemberId, setCurrentMemberId] = useState("");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [activityEditor, setActivityEditor] = useState(null);
  const [memberEditor, setMemberEditor] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setActivities([]); setMembers([]); setMessages([]); setCurrentMemberId(""); setDraft("");
    setActivityEditor(null); setMemberEditor(null); setError(""); setLoading(true);
    Promise.all([
      requestTrip(`/activities?tripId=${trip._id}`),
      requestTrip(`/members?tripId=${trip._id}`),
      requestTrip(`/messages?tripId=${trip._id}`)
    ]).then(([tripActivities, tripMembers, tripMessages]) => {
      if (!active) return;
      setActivities(tripActivities);
      setMembers(tripMembers);
      setMessages(tripMessages);
      setCurrentMemberId(current => tripMembers.some(member => String(member._id) === current)
        ? current : String(tripMembers[0]?._id ?? ""));
    }).catch(loadError => {
      if (active) setError(loadError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [trip._id]);

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !currentMemberId) return;
    setSending(true); setError("");
    try {
      const created = await requestTrip("/messages", "POST", {
        tripId: trip._id,
        senderId: Number(currentMemberId),
        message: text
      });
      setMessages(old => [...old, created]);
      setDraft("");
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setSending(false);
    }
  }

  async function saveActivity(values) {
    setSavingWorkspace(true); setError("");
    try {
      const editing = Boolean(activityEditor?._id);
      const activity = await requestTrip(
        editing ? `/activities/${activityEditor._id}?tripId=${trip._id}` : "/activities",
        editing ? "PATCH" : "POST",
        editing ? values : { ...values, tripId: trip._id }
      );
      setActivities(old => editing
        ? old.map(item => item._id === activity._id ? activity : item)
        : [...old, activity]);
      setActivityEditor(null);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingWorkspace(false);
    }
  }

  async function removeActivity(activity) {
    if (!window.confirm(`Delete ${activity.name}?`)) return;
    setSavingWorkspace(true); setError("");
    try {
      await requestTrip(`/activities/${activity._id}?tripId=${trip._id}`, "DELETE");
      setActivities(old => old.filter(item => item._id !== activity._id));
      if (activityEditor?._id === activity._id) setActivityEditor(null);
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setSavingWorkspace(false);
    }
  }

  async function saveMember(values) {
    setSavingWorkspace(true); setError("");
    try {
      const editing = Boolean(memberEditor?._id);
      const member = await requestTrip(
        editing ? `/members/${memberEditor._id}?tripId=${trip._id}` : "/members",
        editing ? "PATCH" : "POST",
        editing ? values : { ...values, tripId: trip._id }
      );
      setMembers(old => editing
        ? old.map(item => item._id === member._id ? member : item)
        : [...old, member]);
      if (!editing) setCurrentMemberId(current => current || String(member._id));
      setMemberEditor(null);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingWorkspace(false);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.name || "this member"} from the trip?`)) return;
    setSavingWorkspace(true); setError("");
    try {
      await requestTrip(`/members/${member._id}?tripId=${trip._id}`, "DELETE");
      const remaining = members.filter(item => item._id !== member._id);
      setMembers(remaining);
      setCurrentMemberId(current => current === String(member._id)
        ? String(remaining[0]?._id ?? "") : current);
      if (memberEditor?._id === member._id) setMemberEditor(null);
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setSavingWorkspace(false);
    }
  }

  const sortedMessages = [...messages].sort((a, b) => {
    const aTime = Date.parse(a.createdAt || a.timestamp || "");
    const bTime = Date.parse(b.createdAt || b.timestamp || "");
    if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) return aTime - bTime;
    return Number(a._id) - Number(b._id);
  });
  const groupedActivities = activities.reduce((groups, activity) => {
    const day = activity.date || "Date not set";
    (groups[day] ||= []).push(activity);
    return groups;
  }, {});

  return <>
    {error && <p role="alert" className="notice error">{error}</p>}
    <div className="overview-grid">
      <div className="overview-card"><small>Travel dates</small><strong>{displayDate(trip.startDate)} – {displayDate(trip.endDate)}</strong></div>
      <div className="overview-card"><small>Planned budget</small><strong>{money(trip.budget)}</strong></div>
      <section className="overview-card members-card">
        <div className="members-heading"><h2>Members <span>{members.length}</span></h2><button className="icon-button compact-button" aria-label="Add Member" title="Add Member" onClick={() => setMemberEditor({})} disabled={loading || savingWorkspace || memberEditor !== null}><PersonPlusIcon /></button></div>
        {loading ? <p className="muted">Loading members…</p> : members.length
          ? <ul>{members.map(member => <li key={member._id}>
            <div className="member-info">{member.name || "Unnamed member"}{member.email && <small>{member.email}</small>}</div>
            <div className="item-actions"><button className="secondary compact-button icon-button" aria-label="Edit Member" title="Edit Member" onClick={() => setMemberEditor(member)} disabled={savingWorkspace || memberEditor !== null}><PencilIcon /></button></div>
          </li>)}</ul>
          : <p className="muted">No members added yet.</p>}
        {memberEditor !== null && <MemberForm key={memberEditor._id || "new"} member={memberEditor._id ? memberEditor : null} onSave={saveMember} onDelete={() => removeMember(memberEditor)} onCancel={() => setMemberEditor(null)} saving={savingWorkspace} />}
      </section>
    </div>
    <h2 className="workspace-title">Trip chat & itinerary</h2>
    <div className="trip-workspace">
      <section className="chat-panel" aria-label="Trip messages">
        <div className="panel-heading"><div><h2>Messages</h2><p>{trip.name}</p></div>
          {members.length > 0 && <label className="sender-select">Sending as
            <select value={currentMemberId} onChange={event => setCurrentMemberId(event.target.value)}>
              {members.map(member => <option key={member._id} value={member._id}>{member.name || member.email || `Member ${member._id}`}</option>)}
            </select>
          </label>}
        </div>
        <div className="message-list" aria-live="polite">
          {loading ? <p className="muted">Loading conversation…</p> : sortedMessages.length === 0
            ? <p className="muted empty-chat">No messages yet. Start the conversation.</p>
            : sortedMessages.map(item => {
              const sender = members.find(member => member._id === item.senderId);
              const ownMessage = String(item.senderId) === currentMemberId;
              return <article className={ownMessage ? "message own-message" : "message"} key={item._id}>
                <div className="message-meta"><strong>{ownMessage ? "You" : sender?.name || "Trip member"}</strong>
                  {(item.createdAt || item.timestamp) && <time dateTime={item.createdAt || item.timestamp}>{new Date(item.createdAt || item.timestamp).toLocaleString()}</time>}
                </div>
                <p>{item.message}</p>
              </article>;
            })}
        </div>
        <form className="message-form" onSubmit={sendMessage}>
          <input aria-label="Write a message" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Message your trip…" disabled={!currentMemberId || sending} />
          <button disabled={!currentMemberId || !draft.trim() || sending}>{sending ? "Sending…" : "Send"}</button>
        </form>
        {!loading && members.length === 0 && <p className="muted send-hint">Add a trip member before sending messages.</p>}
      </section>
      <aside className="itinerary-panel" aria-label="Trip itinerary">
        <div className="panel-heading"><div><h2>Itinerary</h2><p>{activities.length} planned {activities.length === 1 ? "activity" : "activities"}</p></div><button className="compact-button" onClick={() => setActivityEditor({})} disabled={loading || savingWorkspace || activityEditor !== null}>Add activity</button></div>
        {activityEditor !== null && <ActivityForm key={activityEditor._id || "new"} activity={activityEditor._id ? activityEditor : null} onSave={saveActivity} onDelete={() => removeActivity(activityEditor)} onCancel={() => setActivityEditor(null)} saving={savingWorkspace} />}
        <div className="itinerary-list">
          {loading ? <p className="muted">Loading itinerary…</p> : Object.keys(groupedActivities).length === 0
            ? <p className="muted">No activities planned yet.</p>
            : Object.entries(groupedActivities).sort(([a], [b]) => a.localeCompare(b)).map(([day, dayActivities]) =>
              <section className="itinerary-day" key={day}>
                <h3>{displayDate(day)}</h3>
                {dayActivities.sort((a, b) => (a.time || "").localeCompare(b.time || "")).map(activity =>
                  <article className="activity" key={activity._id}>
                    <strong>{activity.name}</strong>
                    {activity.time && <time>{activity.time}</time>}
                    {activity.location && <p>{activity.location}</p>}
                    {activity.description && <p className="activity-description">{activity.description}</p>}
                    <div className="item-actions activity-actions"><button className="secondary compact-button icon-button" aria-label="Edit Activity" title="Edit Activity" onClick={() => setActivityEditor(activity)} disabled={savingWorkspace || activityEditor !== null}><PencilIcon /></button></div>
                  </article>
                )}
              </section>
            )}
        </div>
      </aside>
    </div>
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