"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Search } from "lucide-react";
import { getToken, request } from "../lib/api";
import type { PublicEvent } from "../lib/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function PublicEvents() {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState<string[]>([]);
  const [busyInstance, setBusyInstance] = useState("");

  async function loadEvents(search = query, from = date) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (from) params.set("from", new Date(`${from}T00:00:00`).toISOString());
    try {
      setEvents(await request<PublicEvent[]>(`/events/public?${params.toString()}`));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load events");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents("", "");
    // Load the public list once when the landing page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function register(eventId: string, instanceId: string) {
    const next = `/app?joinEvent=${encodeURIComponent(eventId)}&instance=${encodeURIComponent(instanceId)}`;
    if (!getToken()) {
      window.location.assign(`/auth?next=${encodeURIComponent(next)}`);
      return;
    }

    setBusyInstance(instanceId);
    setError("");
    try {
      await request(`/events/${eventId}/join/${instanceId}`, { method: "POST" });
      setRegistered((current) => [...current, instanceId]);
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : "Could not register");
    } finally {
      setBusyInstance("");
    }
  }

  return (
    <section className="public-events" id="upcoming-events">
      <div className="public-events-heading">
        <div>
          <span className="eyebrow">OPEN TO EVERYONE</span>
          <h2>Upcoming events</h2>
        </div>
        <form
          className="public-event-filters"
          onSubmit={(event) => {
            event.preventDefault();
            void loadEvents(query, date);
          }}
        >
          <label className="public-search">
            <Search size={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events" />
          </label>
          <label className="public-date-filter">
            <span>From</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <button className="button button-dark" type="submit">Find</button>
        </form>
      </div>

      {error && <p className="public-events-error" role="alert">{error}</p>}
      {loading ? (
        <p className="public-events-empty">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="public-events-empty">No upcoming public events found.</p>
      ) : (
        <div className="public-event-grid">
          {events.map((event) => (
            <article className="public-event-card" key={event._id}>
              {event.imageUrl && (
                <img className="public-event-image" src={event.imageUrl} alt={`${event.name} event`} loading="lazy" />
              )}
              <div className="public-event-card-heading">
                <span className="public-event-icon"><CalendarDays size={18} /></span>
                <h3>{event.name}</h3>
              </div>
              {event.details && <p>{event.details}</p>}
              <div className="public-event-dates">
                {event.instances.map((instance) => (
                  <div className="public-event-date" key={instance._id}>
                    <span>{formatDate(instance.date)}</span>
                    <button
                      className="button button-outline"
                      disabled={busyInstance === instance._id || registered.includes(instance._id)}
                      onClick={() => void register(event._id, instance._id)}
                    >
                      {registered.includes(instance._id) ? "Registered" : busyInstance === instance._id ? "Joining…" : "Register"}
                    </button>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
