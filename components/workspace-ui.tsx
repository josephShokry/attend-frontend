"use client";

import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { User } from "../lib/types";

type FormActionsProps = {
  busy: boolean;
  onCancel: () => void;
  label: string;
};

export function FormActions({ busy, onCancel, label }: FormActionsProps) {
  return (
    <div className="form-actions">
      <button
        type="button"
        className="button button-muted"
        onClick={onCancel}
      >
        Cancel
      </button>
      <button className="button button-dark" disabled={busy}>
        {busy ? "Saving…" : label}
        {!busy && <ArrowRight size={15} />}
      </button>
    </div>
  );
}

type EmptyStateProps = {
  title: string;
  text: string;
  action?: string;
  onClick?: () => void;
};

export function EmptyState({
  title,
  text,
  action,
  onClick,
}: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Sparkles size={20} />
      </span>
      <b>{title}</b>
      <p>{text}</p>
      {action && (
        <button className="text-button" onClick={onClick}>
          {action} <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}

type ModalProps = {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
};

export function Modal({ title, children, onClose }: ModalProps) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">ATTEND</span>
            <h2>{title}</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

type PeoplePickerProps = {
  users: User[];
  selected: string[];
  eligible?: string[];
  mode: "register" | "attend";
  eventName: string;
  date: string;
  saving: boolean;
  onCancel: () => void;
  onSave: (ids: string[]) => void;
};

export function PeoplePicker({
  users,
  selected,
  eligible,
  mode,
  eventName,
  date,
  saving,
  onCancel,
  onSave,
}: PeoplePickerProps) {
  const [checked, setChecked] = useState<string[]>(selected);
  const [query, setQuery] = useState("");

  const choices = users.filter(
    (user) => !eligible || eligible.includes(user._id),
  );
  const filteredChoices = choices.filter((user) =>
    user.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const alreadySelected = new Set(selected);
  const dateLabel = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));

  function toggleUser(userId: string, isChecked: boolean) {
    setChecked((current) =>
      isChecked
        ? [...current, userId]
        : current.filter((id) => id !== userId),
    );
  }

  return (
    <div className="picker-content">
      <div className="modal-context">
        <CalendarDays size={16} />
        <span>
          {eventName} · {dateLabel}
        </span>
      </div>

      <p className="picker-hint">
        {mode === "register"
          ? "Choose who's joining."
          : "Mark who's here."}
      </p>

      {choices.length === 0 ? (
        <div className="picker-empty">
          {users.length ? "Register people first." : "Add people first."}
        </div>
      ) : (
        <>
          <div className="search-field picker-search">
            <Search size={17} />
            <input
              aria-label="Search people by name"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name"
            />
          </div>

          {filteredChoices.length > 0 ? (
            <div className="picker-list">
              {filteredChoices.map((user) => {
                const userIndex = choices.findIndex(
                  (choice) => choice._id === user._id,
                );
                const isAlreadySelected = alreadySelected.has(user._id);

                return (
                  <label className="picker-person" key={user._id}>
                    <span className={`person-avatar tone-${userIndex % 5}`}>
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="picker-name">{user.name}</span>
                    {isAlreadySelected && (
                      <span className="already-label">Saved</span>
                    )}
                    <input
                      type="checkbox"
                      checked={checked.includes(user._id)}
                      disabled={isAlreadySelected}
                      onChange={(event) =>
                        toggleUser(user._id, event.target.checked)
                      }
                    />
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="picker-empty">No matching names.</div>
          )}
        </>
      )}

      <div className="form-actions">
        <button className="button button-muted" onClick={onCancel}>
          Cancel
        </button>
        <button
          className="button button-dark"
          disabled={saving || checked.length === 0}
          onClick={() => onSave(checked)}
        >
          {saving
            ? "Saving…"
            : mode === "register"
              ? "Save registrations"
              : "Save attendance"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
