"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, CalendarDays, Check, CheckCheck, ChevronDown, CircleHelp, Clock3, Plus, Search, Settings2, Sparkles, Users, X } from "lucide-react";

const API = (process.env.NEXT_PUBLIC_ATTEND_API_URL || "http://localhost:3000/api").replace(/\/$/, "");
type User = { _id: string; name: string };
type Instance = { _id: string; date: string; registeredUserIds: string[]; attendanceUserIds: string[] };
type Event = { _id: string; name: string; details: string; instances: Instance[] };
type Tab = "overview" | "people" | "events";
type ApiStatus = "checking" | "connected" | "error";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, { ...options, headers: { "Content-Type": "application/json", ...options?.headers } });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try { message = (await response.json()).message || message; } catch { /* use status */ }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

function dateLabel(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en", options || { month: "short", day: "numeric", year: "numeric" }).format(new Date(date));
}

export default function Workspace() {
  const [tab, setTab] = useState<Tab>("overview");
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<"user" | "event" | "instance" | "register" | "attend" | null>(null);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [selectedInstance, setSelectedInstance] = useState("");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async (): Promise<boolean> => {
    setError("");
    setApiStatus("checking");
    try {
      const [u, e] = await Promise.all([request<User[]>("/users"), request<Event[]>("/events")]);
      setUsers(u); setEvents(e); setApiStatus("connected"); return true;
    } catch (err) { setApiStatus("error"); setError(err instanceof Error ? err.message : "Could not connect to the attend server"); return false; }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const allInstances = useMemo(() => events.flatMap(event => event.instances.map(instance => ({ ...instance, event }))), [events]);
  const thisWeek = allInstances.filter(instance => new Date(instance.date) >= new Date() && new Date(instance.date) < new Date(Date.now() + 7 * 86400000));
  const activeEvent = events.find(event => event._id === selectedEvent);
  const activeInstance = activeEvent?.instances.find(instance => instance._id === selectedInstance);
  const filteredUsers = users.filter(user => user.name.toLowerCase().includes(query.toLowerCase()));
  const filteredEvents = events.filter(event => event.name.toLowerCase().includes(query.toLowerCase()));

  async function save(action: () => Promise<unknown>, message: string) {
    setSaving(true); setError("");
    try { await action(); const loaded = await refresh(); if (!loaded) return; setModal(null); setNotice(message); window.setTimeout(() => setNotice(""), 3200); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setSaving(false); }
  }
  function chooseAction(event: Event, action: "instance" | "register" | "attend") {
    setSelectedEvent(event._id); setSelectedInstance(event.instances[0]?._id || ""); setModal(action);
  }

  return <div className="workspace"><aside className="sidebar"><Link className="brand side-brand" href="/"><span className="brand-mark"><CheckCheck size={18}/></span> attend<span className="brand-dot">.</span></Link><div className="workspace-picker"><span className="workspace-avatar">S</span><span><b>Studio Gather</b><small>Personal workspace</small></span><ChevronDown size={15}/></div><div className="nav-caption">WORKSPACE</div><nav className="side-nav">
    <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}><span className="side-nav-icon"><Sparkles size={17}/></span>Overview</button>
    <button className={tab === "people" ? "active" : ""} onClick={() => setTab("people")}><span className="side-nav-icon"><Users size={17}/></span>People<span className="nav-count">{users.length}</span></button>
    <button className={tab === "events" ? "active" : ""} onClick={() => setTab("events")}><span className="side-nav-icon"><CalendarDays size={17}/></span>Events<span className="nav-count">{events.length}</span></button>
  </nav><div className="side-bottom"><div className="help-card"><div className="help-mark"><CircleHelp size={17}/></div><b>Here to help</b><p>Your people and moments, all in one place.</p></div><Link href="/" className="side-footer"><ArrowLeft size={16}/> Back to home</Link><div className="profile-row"><span className="profile-avatar">S</span><span><b>Studio Gather</b><small>Workspace admin</small></span><Settings2 size={17}/></div></div></aside>

  <main className="work-main"><header className="work-header"><div className="breadcrumb">Workspace <span>/</span> <b>{tab === "overview" ? "Overview" : tab === "people" ? "People" : "Events"}</b></div><div className="header-right"><div className={`connection-state ${apiStatus}`}><i/>{apiStatus === "connected" ? "Connected to attend API" : apiStatus === "error" ? "API unavailable" : "Checking API…"}</div><span className="header-divider"/><button className="icon-button" title="Help"><CircleHelp size={18}/></button><span className="profile-avatar small">S</span></div></header>
    <div className="work-content">
    {error && <div className="alert"><span>{error}</span><button onClick={() => void refresh()}>Retry <ArrowRight size={14}/></button><button className="alert-close" onClick={() => setError("")}><X size={16}/></button></div>}
    {notice && <div className="toast"><Check size={16}/>{notice}</div>}
    {tab === "overview" && <>
      <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR LITTLE CORNER OF THE WORLD</div><h1>A lovely day to<br/><em>bring people together.</em></h1><p>Here's what's happening with your community.</p></div><button className="button button-dark" onClick={() => setModal("event")}><Plus size={17}/> Create an event</button></section>
      <section className="stat-grid"><div className="stat-card"><div className="stat-head">People in your circle<span className="stat-icon people-stat"><Users size={17}/></span></div><div className="stat-value">{loading ? "—" : users.length}</div><div className="stat-foot"><span className="stat-dot pink"/> Ready to gather</div></div><div className="stat-card"><div className="stat-head">Events planned<span className="stat-icon events-stat"><CalendarDays size={17}/></span></div><div className="stat-value">{loading ? "—" : events.length}</div><div className="stat-foot"><span className="stat-dot lavender"/> {allInstances.length} dates on the calendar</div></div><div className="stat-card highlight-stat"><div className="stat-head">Coming up this week<span className="stat-icon week-stat"><Sparkles size={17}/></span></div><div className="stat-value">{loading ? "—" : thisWeek.length}</div><div className="stat-foot"><span className="stat-dot green-dot"/> Gathering moments ahead</div></div></section>
      <section className="overview-grid"><div className="panel upcoming-panel"><div className="panel-heading"><div><span className="eyebrow">ON THE CALENDAR</span><h2>Upcoming gatherings</h2></div><button className="text-button" onClick={() => setTab("events")}>All events <ArrowRight size={15}/></button></div>{allInstances.filter(i => new Date(i.date) >= new Date()).sort((a,b) => +new Date(a.date) - +new Date(b.date)).slice(0,4).length ? allInstances.filter(i => new Date(i.date) >= new Date()).sort((a,b) => +new Date(a.date) - +new Date(b.date)).slice(0,4).map(i => <div className="gathering-row" key={i._id}><div className="date-tile"><b>{dateLabel(i.date, { day: "2-digit" })}</b><small>{dateLabel(i.date, { month: "short" }).toUpperCase()}</small></div><div className="gathering-info"><b>{i.event.name}</b><span>{i.event.details || "A moment to look forward to"}</span></div><div className="gathering-meta"><span><Users size={14}/>{i.registeredUserIds.length} coming</span><span><Clock3 size={14}/>{dateLabel(i.date, { weekday: "short", hour: "numeric", minute: "2-digit" })}</span></div><button className="row-menu" title="Manage attendance" onClick={() => { setSelectedEvent(i.event._id); setSelectedInstance(i._id); setModal("attend"); }}><ArrowRight size={16}/></button></div>) : <EmptyState title="Your calendar is open" text="Add an event and give everyone something to look forward to." action="Create your first event" onClick={() => setModal("event")}/>}</div>
        <div className="panel quick-panel"><div className="eyebrow">A GOOD PLACE TO START</div><h2>Make it happen</h2><p>Gather your people around something lovely.</p><button className="quick-action" onClick={() => setModal("user")}><span className="quick-icon peach"><Users size={17}/></span><span><b>Add someone</b><small>Grow your circle</small></span><ArrowRight size={16}/></button><button className="quick-action" onClick={() => setModal("event")}><span className="quick-icon lilac"><CalendarDays size={17}/></span><span><b>Create an event</b><small>Make a plan together</small></span><ArrowRight size={16}/></button><button className="quick-action" onClick={() => { if (events.length) chooseAction(events[0], "instance"); else setError("Create an event before adding a date."); }}><span className="quick-icon green"><Plus size={17}/></span><span><b>Add a date</b><small>Pick the next occasion</small></span><ArrowRight size={16}/></button></div></section>
      <section className="panel recent-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR COMMUNITY</span><h2>People in your circle</h2></div><button className="text-button" onClick={() => setTab("people")}>See everyone <ArrowRight size={15}/></button></div>{users.length ? <div className="people-strip">{users.slice(0,8).map((user, i) => <div className="person-chip" key={user._id}><span className={`person-avatar tone-${i % 5}`}>{user.name.trim().charAt(0).toUpperCase()}</span><span>{user.name}</span></div>)}{users.length > 8 && <button className="more-people" onClick={() => setTab("people")}>+{users.length - 8} more</button>}</div> : <EmptyState title="Your people are waiting" text="Add the first person to your community." action="Add someone" onClick={() => setModal("user")}/>}</section>
    </>}

    {tab === "people" && <><div className="page-heading"><div><div className="eyebrow">THE PEOPLE WHO MAKE IT SPECIAL</div><h1>Your people</h1><p>A little community, all together in one place.</p></div><button className="button button-dark" onClick={() => setModal("user")}><Plus size={17}/> Add a person</button></div><div className="toolbar"><div className="search-field"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find someone..."/></div><span className="result-count">{filteredUsers.length} {filteredUsers.length === 1 ? "person" : "people"}</span></div><div className="panel people-table">{filteredUsers.length ? filteredUsers.map((user, i) => <div className="person-row" key={user._id}><span className={`person-avatar tone-${i % 5}`}>{user.name.trim().charAt(0).toUpperCase()}</span><span className="person-name">{user.name}</span><span className="member-label"><i/> In your circle</span></div>) : <EmptyState title={query ? "No one by that name" : "Your circle starts here"} text={query ? "Try another name." : "Add a person and start building your community."} action={query ? undefined : "Add someone"} onClick={() => setModal("user")}/>}</div></>}

    {tab === "events" && <><div className="page-heading"><div><div className="eyebrow">LITTLE MOMENTS, ALL IN ONE PLACE</div><h1>Your events</h1><p>Plan the next time you’ll all be together.</p></div><button className="button button-dark" onClick={() => setModal("event")}><Plus size={17}/> Create an event</button></div><div className="toolbar"><div className="search-field"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find an event..."/></div><span className="result-count">{filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"}</span></div><div className="event-list">{filteredEvents.length ? filteredEvents.map(event => <article className="panel event-card" key={event._id}><div className="event-card-top"><span className="event-card-icon"><CalendarDays size={20}/></span><div><h2>{event.name}</h2><p>{event.details || "A moment to look forward to"}</p></div><span className="instance-count">{event.instances.length} {event.instances.length === 1 ? "date" : "dates"}</span><button className="button button-outline" onClick={() => chooseAction(event, "instance")}><Plus size={15}/> Add a date</button></div>{event.instances.length > 0 && <div className="instance-list">{[...event.instances].sort((a,b) => +new Date(a.date) - +new Date(b.date)).map(instance => <div className="instance-row" key={instance._id}><span className="instance-date"><CalendarDays size={15}/>{dateLabel(instance.date, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span><span className="instance-stat"><Users size={14}/>{instance.registeredUserIds.length} registered</span><span className="instance-stat"><Check size={14}/>{instance.attendanceUserIds.length} attended</span><div className="instance-actions"><button onClick={() => { setSelectedEvent(event._id); setSelectedInstance(instance._id); setModal("register"); }}>Register</button><button onClick={() => { setSelectedEvent(event._id); setSelectedInstance(instance._id); setModal("attend"); }}>Take attendance <ArrowRight size={14}/></button></div></div>)}</div>}{!event.instances.length && <div className="no-instances">No dates yet. <button onClick={() => chooseAction(event, "instance")}>Add the first date <ArrowRight size={14}/></button></div>}</article>) : <div className="panel"><EmptyState title={query ? "No matching events" : "Something good starts here"} text={query ? "Try another search." : "Create an event and bring your people together."} action={query ? undefined : "Create an event"} onClick={() => setModal("event")}/></div>}</div></>}
    <footer className="work-footer"><span>Made for showing up <span className="footer-heart">♥</span></span><span>Attend workspace</span></footer>
    </div>
  </main>
  {modal && <Modal title={modal === "user" ? "Add someone to your circle" : modal === "event" ? "Create an event" : modal === "instance" ? "Add a date" : modal === "register" ? "Register people" : "Take attendance"} onClose={() => setModal(null)}>
    {modal === "user" && <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const name = String(data.get("name") || "").trim(); if (name) void save(() => request("/users", { method: "POST", body: JSON.stringify({ name }) }), `${name} added to your circle`); }}><label>What should we call them?<input name="name" autoFocus placeholder="e.g. Alex Morgan" required maxLength={100}/></label><p className="form-hint">Names are kept unique in your workspace.</p><FormActions busy={saving} onCancel={() => setModal(null)} label="Add to my circle"/></form>}
    {modal === "event" && <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const name = String(data.get("name") || "").trim(); const details = String(data.get("details") || "").trim(); if (name) void save(() => request("/events", { method: "POST", body: JSON.stringify({ name, details }) }), `${name} is on the calendar`); }}><label>Give it a name<input name="name" autoFocus placeholder="e.g. Sunday supper" required maxLength={200}/></label><label>A little detail<textarea name="details" placeholder="What are you gathering for?" rows={3}/></label><FormActions busy={saving} onCancel={() => setModal(null)} label="Create event"/></form>}
    {modal === "instance" && activeEvent && <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const date = String(data.get("date") || ""); if (date) void save(() => request(`/events/${activeEvent._id}/instances`, { method: "POST", body: JSON.stringify({ date: new Date(date).toISOString() }) }), "Date added to the calendar"); }}><div className="modal-context"><CalendarDays size={16}/>{activeEvent.name}</div><label>When are you getting together?<input type="datetime-local" name="date" autoFocus required/></label><FormActions busy={saving} onCancel={() => setModal(null)} label="Add date"/></form>}
    {(modal === "register" || modal === "attend") && activeEvent && activeInstance && <PeoplePicker key={`${modal}-${activeInstance._id}`} users={users} selected={modal === "register" ? activeInstance.registeredUserIds : activeInstance.attendanceUserIds} eligible={modal === "attend" ? activeInstance.registeredUserIds : undefined} mode={modal} eventName={activeEvent.name} date={activeInstance.date} saving={saving} onCancel={() => setModal(null)} onSave={ids => void save(() => request(`/events/${activeEvent._id}/instances/${activeInstance._id}/${modal}`, { method: "POST", body: JSON.stringify({ userIds: ids }) }), modal === "register" ? "People registered for the event" : "Attendance saved — thanks for showing up")}/>}</Modal>}
  </div>;
}

function FormActions({ busy, onCancel, label }: { busy: boolean; onCancel: () => void; label: string }) { return <div className="form-actions"><button type="button" className="button button-muted" onClick={onCancel}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? "Saving..." : label} {!busy && <ArrowRight size={15}/>}</button></div>; }
function EmptyState({ title, text, action, onClick }: { title: string; text: string; action?: string; onClick?: () => void }) { return <div className="empty-state"><span className="empty-icon"><Sparkles size={20}/></span><b>{title}</b><p>{text}</p>{action && <button className="text-button" onClick={onClick}>{action} <ArrowRight size={15}/></button>}</div>; }
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) { return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal"><div className="modal-head"><div><span className="eyebrow">A SMALL STEP, A GOOD THING</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>{children}</section></div>; }
function PeoplePicker({ users, selected, eligible, mode, eventName, date, saving, onCancel, onSave }: { users: User[]; selected: string[]; eligible?: string[]; mode: "register" | "attend"; eventName: string; date: string; saving: boolean; onCancel: () => void; onSave: (ids: string[]) => void }) {
  const [checked, setChecked] = useState<string[]>(selected);
  const choices = users.filter(user => !eligible || eligible.includes(user._id));
  const already = new Set(selected);
  return <div className="picker-content"><div className="modal-context"><CalendarDays size={16}/><span>{eventName} · {dateLabel(date, { month: "short", day: "numeric", year: "numeric" })}</span></div><p className="picker-hint">{mode === "register" ? "Choose who's joining this gathering." : "Mark everyone who made it."}</p>{!choices.length ? <div className="picker-empty">{users.length ? "Register people for this date first." : "Add people to your circle first."}</div> : <div className="picker-list">{choices.map((user, i) => <label className="picker-person" key={user._id}><span className={`person-avatar tone-${i % 5}`}>{user.name.charAt(0).toUpperCase()}</span><span className="picker-name">{user.name}</span>{already.has(user._id) && <span className="already-label">Already {mode === "register" ? "registered" : "marked present"}</span>}<input type="checkbox" checked={checked.includes(user._id)} disabled={already.has(user._id)} onChange={e => setChecked(list => e.target.checked ? [...list, user._id] : list.filter(id => id !== user._id))}/></label>)}</div>}<div className="form-actions"><button className="button button-muted" onClick={onCancel}>Cancel</button><button className="button button-dark" disabled={saving || !checked.length} onClick={() => onSave(checked)}>{saving ? "Saving..." : mode === "register" ? "Save registrations" : "Save attendance"} <ArrowRight size={15}/></button></div></div>;
}
