"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, Sparkles, X } from "lucide-react";
import type { User } from "../lib/types";

export function FormActions({ busy, onCancel, label }: { busy: boolean; onCancel: () => void; label: string }) {
  return <div className="form-actions"><button type="button" className="button button-muted" onClick={onCancel}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : label} {!busy && <ArrowRight size={15}/>}</button></div>;
}

export function EmptyState({ title, text, action, onClick }: { title: string; text: string; action?: string; onClick?: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><Sparkles size={20}/></span><b>{title}</b><p>{text}</p>{action && <button className="text-button" onClick={onClick}>{action} <ArrowRight size={15}/></button>}</div>;
}

export function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal"><div className="modal-head"><div><span className="eyebrow">ATTEND</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>{children}</section></div>;
}

export function PeoplePicker({ users, selected, eligible, mode, eventName, date, saving, onCancel, onSave }: { users: User[]; selected: string[]; eligible?: string[]; mode: "register" | "attend"; eventName: string; date: string; saving: boolean; onCancel: () => void; onSave: (ids: string[]) => void }) {
  const [checked, setChecked] = useState<string[]>(selected);
  const choices = users.filter(user => !eligible || eligible.includes(user._id));
  const already = new Set(selected);
  return <div className="picker-content"><div className="modal-context"><CalendarDays size={16}/><span>{eventName} · {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(date))}</span></div><p className="picker-hint">{mode === "register" ? "Choose who's joining." : "Mark who's here."}</p>{!choices.length ? <div className="picker-empty">{users.length ? "Register people first." : "Add people first."}</div> : <div className="picker-list">{choices.map((user, i) => <label className="picker-person" key={user._id}><span className={`person-avatar tone-${i % 5}`}>{user.name.charAt(0).toUpperCase()}</span><span className="picker-name">{user.name}</span>{already.has(user._id) && <span className="already-label">Saved</span>}<input type="checkbox" checked={checked.includes(user._id)} disabled={already.has(user._id)} onChange={e => setChecked(list => e.target.checked ? [...list, user._id] : list.filter(id => id !== user._id))}/></label>)}</div>}<div className="form-actions"><button className="button button-muted" onClick={onCancel}>Cancel</button><button className="button button-dark" disabled={saving || !checked.length} onClick={() => onSave(checked)}>{saving ? "Saving…" : mode === "register" ? "Save registrations" : "Save attendance"} <ArrowRight size={15}/></button></div></div>;
}
