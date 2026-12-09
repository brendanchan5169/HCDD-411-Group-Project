import React, { useEffect, useState } from "react";

const sections = {
  activities: { title: "Itinerary", fields: ["name", "date", "time", "location"] },
  members: { title: "Members", fields: ["name", "email"] },
  messages: { title: "Messages", fields: ["senderId", "message"] }
};
const labels = { name: "Name", date: "Date", time: "Time", location: "Location", email: "Email", senderId: "Sender", message: "Message" };

async function request(url, method = "GET", body) {
  const response = await fetch(url, {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    })
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error((data && data.error) || "Request failed.");
  return data;
}

function emptyForm(section) {
  return Object.fromEntries(sections[section].fields.map(field => [field, ""]));
}

function ResourceForm({ section, form, setForm, members, editing, busy, onSave, onCancel }) {
  const fields = editing && section === "messages" ? ["message"] : sections[section].fields;
  return <form className="workspace-form" onSubmit={onSave}>
    {fields.map(field => <label key={field}>
      {labels[field]}
      {field === "senderId" ? <select required value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })}>
        <option value="">Select a member</option>
        {members.map(member => <option key={member._id} value={member._id}>{member.name}</option>)}
      </select> : field === "message" ? <textarea required value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} /> :
        <input required type={field === "date" ? "date" : field === "email" ? "email" : "text"} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} placeholder={field === "time" ? "10:00 AM" : undefined} />}
    </label>)}
    <div className="workspace-actions"><button type="submit" disabled={busy}>{editing ? "Save changes" : "Add"}</button><button type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}

function ResourceList({ section, items, formatDate, onEdit, onDelete, busy }) {
  if (!items.length) return <p>No {section} yet.</p>;
  return <div className="workspace-list">{items.map(item => <article className="workspace-item" key={item._id}>
    {section === "activities" && <><strong>{item.name}</strong><div>{formatDate(item.date)} · {item.time}</div><div>{item.location}</div></>}
    {section === "members" && <><strong>{item.name}</strong><div>{item.email}</div></>}
    {section === "messages" && <><strong>{item.senderName || `Member ${item.senderId}`}</strong><div>{item.message}</div><small>{item.timestamp ? new Date(item.timestamp).toLocaleString() : ""}</small></>}
    <div className="workspace-actions"><button type="button" disabled={busy} onClick={() => onEdit(item)}>Edit</button><button type="button" disabled={busy} onClick={() => onDelete(item)}>Delete</button></div>
  </article>)}</div>;
}

// Render with key={trip._id} so switching trips resets local workspace state.
export default function TripWorkspace({ tripId, formatDate, Icon }) {
  const [section, setSection] = useState(null);
  const [people, setPeople] = useState([]);
  const [memberError, setMemberError] = useState("");
  const [memberLoading, setMemberLoading] = useState(true);
  const [memberRevision, setMemberRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setMemberLoading(true);
    setMemberError("");
    request(`/trips/${tripId}/members`)
      .then(data => { if (active) setPeople(data); })
      .catch(error => { if (active) setMemberError(error.message); })
      .finally(() => { if (active) setMemberLoading(false); });
    return () => { active = false; };
  }, [tripId, memberRevision]);
  const cards = [
    { key: "activities", icon: "itinerary", title: "Itinerary", text: "Shape your days and keep every plan in one place.", action: "Build itinerary" },
    { key: "messages", icon: "message", title: "Messages", text: "Keep conversations connected to the trip.", action: "Open messages" }
  ];
    return <section className="trip-workspace">
    <div className="workspace-header">
    <h2>Trip workspace</h2>
    <button
      type="button"
      className="manage-members"
      aria-pressed={section === "members"}
      onClick={() => setSection("members")}
    >
      <Icon name="people" />
      Manage Members
      </button>
    </div>
    <div className="member-summary"><strong>Members:</strong>
    {memberLoading ? <small>Loading…</small> :
      memberError ? <small role="alert">{memberError}</small> :
      people.length === 0 ? <small>No members yet</small> :
      people.map(person =>
        <span className="member-chip" key={person._id}>
          {person.name}</span>)}</div>
    <div className="workspace-cards">
      {cards.map(card => <button type="button" className={`workspace-card ${card.key}`} key={card.key} aria-pressed={section === card.key} onClick={() => setSection(card.key)}>
        <span className="workspace-card-icon"><Icon name={card.icon} /></span>
        <strong>{card.title}</strong><span className="card-description">{card.text}</span>
        <span className="card-link">{card.action}<Icon name="arrow" /></span>
      </button>)}
    </div>
    {section && <div className="workspace-open">
      <div className="workspace-panel-top"><button type="button" className="secondary" onClick={() => setSection(null)}><Icon name="x" /> Close</button></div>
  <WorkspaceSection key={`${tripId}-${section}`} tripId={tripId} section={section} formatDate={formatDate} Icon={Icon} onMembersChanged={() => setMemberRevision(value => value + 1)} />    
  </div>}
  </section>;
}

function WorkspaceSection({ tripId, section, formatDate, onMembersChanged, Icon }) {
  const [items, setItems] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const base = `/trips/${tripId}/${section}`;
  useEffect(() => {
    let active = true;
    setBusy(true); setError("");
    Promise.all([request(base), section === "messages" ? request(`/trips/${tripId}/members`) : Promise.resolve([])])
      .then(([data, people]) => { if (active) { setItems(data); setMembers(people); } })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [base, tripId, section, revision]);

function edit(item) {
  setEditing(item._id);
  const formData = {};
  for (const field of sections[section].fields) {
    if (item[field] === null || item[field] === undefined) { formData[field] = "";
    } else {
      formData[field] = String(item[field]);}}
  setForm(formData);
  setError("");
}
function cancel() { setForm(null); setEditing(null); }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError("");
    const body = { ...form };
    if (section === "messages") {
      if (editing !== null) delete body.senderId;
      else body.senderId = Number(body.senderId);
    }
    try {
      await request(editing === null ? base : `${base}/${editing}`, editing === null ? "POST" : "PATCH", body);
      cancel(); setRevision(value => value + 1); if (section === "members") onMembersChanged();
    } catch (err) { setError(err.message); setBusy(false); }
  }
  async function remove(item) {
    if (!window.confirm("Delete this item?")) return;
    setBusy(true); setError("");
    try { await request(`${base}/${item._id}`, "DELETE"); if (editing === item._id) cancel(); setRevision(value => value + 1); if (section === "members") onMembersChanged(); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return <div className="workspace-section">
  <div className="workspace-actions"> <h3>{sections[section].title}</h3> 
  <button type="button" className="workspace-primary" 
  disabled={busy || (section === "messages" && !members.length)} 
  onClick={
    () => { 
      setEditing(null); 
      setForm(emptyForm(section)); }} 
      > + {section === "activities" ? "Add activity" : section === "members" ? "Add member" : "Send message"} 
      </button> 
      <button
      type="button" className="secondary workspace-refresh" disabled={busy}
      onClick={() => {
        setRevision(value => value + 1);
        if (section === "members") onMembersChanged();
      }}
      >
  <Icon name="refresh" />
  Refresh
  </button> </div>    
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading or saving...</p>}
    {section === "messages" && !busy && !members.length && <p>Add a group member before sending messages.</p>}
    {form && <ResourceForm section={section} form={form} setForm={setForm} members={members} editing={editing !== null} busy={busy} onSave={save} onCancel={cancel} />}
    <ResourceList section={section} items={items} formatDate={formatDate} onEdit={edit} onDelete={remove} busy={busy} />
  </div>;
}