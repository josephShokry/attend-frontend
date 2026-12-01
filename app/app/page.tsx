"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileSpreadsheet,
  ClipboardCheck,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { EmptyState, FormActions, Modal, PeoplePicker } from "../../components/workspace-ui";
import { AttendanceReport } from "../../components/attendance-report";
import { getToken, request } from "../../lib/api";
import type { Account, ApiStatus, Event, Instance, Tab, User } from "../../lib/types";

function dateLabel(date: string, options?: Intl.DateTimeFormatOptions) {
  const format = options || {
    month: "short",
    day: "numeric",
    year: "numeric",
  };

  return new Intl.DateTimeFormat("en", format).format(new Date(date));
}

export default function Workspace() {
  const [tab, setTab] = useState<Tab>("overview");
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<
    "user" | "event" | "edit-event" | "instance" | "register" | "attend" | null
  >(null);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [selectedInstance, setSelectedInstance] = useState("");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [reportEvent, setReportEvent] = useState<Event | null>(null);
  const [account, setAccount] = useState<Account | null>(null);

  const refresh = useCallback(async (): Promise<boolean> => {
    setError("");
    setApiStatus("checking");

    try {
      const [nextUsers, nextEvents] = await Promise.all([
        request<User[]>("/users"),
        request<Event[]>("/events"),
      ]);

      setUsers(nextUsers);
      setEvents(nextEvents);
      setApiStatus("connected");
      return true;
    } catch (requestError) {
      setApiStatus("error");
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not connect to the attend server",
      );
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!getToken()) {
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.replace(`/auth?next=${encodeURIComponent(next || "/app")}`);
      return;
    }

    void (async () => {
      let user: Account;
      try {
        user = await request<Account>("/auth/me");
      } catch {
        localStorage.removeItem("attend_token");
        window.location.replace(`/auth?next=${encodeURIComponent("/app")}`);
        return;
      }
      if (!active) return;

      setAccount(user);
      await refresh();
      const params = new URLSearchParams(window.location.search);
      const eventId = params.get("joinEvent");
      const instanceId = params.get("instance");
      if (eventId && instanceId) {
        try {
          await request(`/events/${eventId}/join/${instanceId}`, { method: "POST" });
          window.history.replaceState({}, "", "/app");
          setNotice("You’re registered for the event");
        } catch (joinError) {
          setError(joinError instanceof Error ? joinError.message : "Could not register for the event");
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [refresh]);

  const allInstances = useMemo(
    () =>
      events.flatMap((event) =>
        event.instances.map((instance) => ({ ...instance, event })),
      ),
    [events],
  );
  const thisWeek = allInstances.filter((instance) => {
    const eventDate = new Date(instance.date);
    const now = new Date();
    const nextWeek = new Date(Date.now() + 7 * 86400000);

    return eventDate >= now && eventDate < nextWeek;
  });
  const upcomingInstances = allInstances
    .filter((instance) => new Date(instance.date) >= new Date())
    .sort((a, b) => +new Date(a.date) - +new Date(b.date))
    .slice(0, 4);
  const activeEvent = events.find((event) => event._id === selectedEvent);
  const activeInstance = activeEvent?.instances.find(
    (instance) => instance._id === selectedInstance,
  );
  const normalizedQuery = query.toLowerCase();
  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(normalizedQuery),
  );
  const filteredEvents = events.filter((event) =>
    event.name.toLowerCase().includes(normalizedQuery),
  );

  async function save(action: () => Promise<unknown>, message: string) {
    setSaving(true);
    setError("");

    try {
      await action();
      const loaded = await refresh();

      if (!loaded) return;

      setModal(null);
      setNotice(message);
      window.setTimeout(() => setNotice(""), 3200);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Something went wrong",
      );
    } finally {
      setSaving(false);
    }
  }

  function chooseAction(
    event: Event,
    action: "instance" | "register" | "attend",
    instance?: Instance,
  ) {
    setSelectedEvent(event._id);
    setSelectedInstance(instance?._id || event.instances[0]?._id || "");
    setModal(action);
  }

  function openInstanceAction(
    event: Event,
    instance: Instance,
    action: "register" | "attend",
  ) {
    chooseAction(event, action, instance);
  }

  function editEvent(event: Event) {
    setSelectedEvent(event._id);
    setModal("edit-event");
  }

  function deleteEvent(event: Event) {
    if (!window.confirm(`Delete “${event.name}” and its attendance records?`)) return;
    void save(
      () => request(`/events/${event._id}`, { method: "DELETE" }),
      `${event.name} deleted`,
    );
  }

  function handleAddUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();

    if (!name) return;

    void save(
      () => request("/users", { method: "POST", body: JSON.stringify({ name }) }),
      `${name} added to your circle`,
    );
  }

  function handleCreateEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const details = String(formData.get("details") || "").trim();
    const visibility = String(formData.get("visibility") || "public");
    const imageFile = formData.get("imageFile");

    if (!name) return;

    const eventId = modal === "edit-event" ? selectedEvent : null;
    void save(
      async () => {
        let imageUrl = activeEvent?.imageUrl;
        if (imageFile instanceof File && imageFile.size > 0) {
          if (!["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)) {
            throw new Error("Choose a JPG, PNG, or WebP image.");
          }
          if (imageFile.size > 5 * 1024 * 1024) {
            throw new Error("Event images must be 5 MB or smaller.");
          }
          const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "-");
          const blob = await upload(`event-images/${Date.now()}-${safeName}`, imageFile, {
            access: "public",
            handleUploadUrl: "/api/event-image/upload",
            clientPayload: JSON.stringify({ token: getToken() }),
          });
          imageUrl = blob.url;
        }

        return request(eventId ? `/events/${eventId}` : "/events", {
          method: eventId ? "PUT" : "POST",
          body: JSON.stringify({ name, details, visibility, imageUrl }),
        });
      },
      eventId ? `${name} updated` : `${name} is on the calendar`,
    );
  }

  function handleAddInstance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeEvent) return;

    const formData = new FormData(event.currentTarget);
    const date = String(formData.get("date") || "");

    if (!date) return;

    void save(
      () =>
        request(`/events/${activeEvent._id}/instances`, {
          method: "POST",
          body: JSON.stringify({ date: new Date(date).toISOString() }),
        }),
      "Date added to the calendar",
    );
  }

  const modalTitle = getModalTitle(modal);

  return (
    <div className="workspace">
      <WorkspaceSidebar
        tab={tab}
        userCount={users.length}
        eventCount={events.length}
        accountName={account?.name || "Your workspace"}
        onChangeTab={setTab}
        onSignOut={() => {
          localStorage.removeItem("attend_token");
          window.location.replace("/auth");
        }}
      />

      <main className="work-main">
        <WorkspaceHeader
          tab={tab}
          apiStatus={apiStatus}
          accountName={account?.name || "Account"}
          onSignOut={() => {
            localStorage.removeItem("attend_token");
            window.location.replace("/auth");
          }}
        />

        <div className="work-content">
          {error && (
            <div className="alert">
              <span>{error}</span>
              <button onClick={() => void refresh()}>
                Retry <ArrowRight size={14} />
              </button>
              <button
                className="alert-close"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {notice && (
            <div className="toast">
              <Check size={16} /> {notice}
            </div>
          )}

          {tab === "overview" && (
            <OverviewPage
              loading={loading}
              users={users}
              events={events}
              allInstances={allInstances}
              upcomingInstances={upcomingInstances}
              thisWeekCount={thisWeek.length}
              onCreateEvent={() => setModal("event")}
              onAddPerson={() => setModal("user")}
              onAddDate={() => {
                if (events.length > 0) {
                  chooseAction(events[0], "instance");
                } else {
                  setError("Create an event before adding a date.");
                }
              }}
              onManageAttendance={(event, instance) =>
                openInstanceAction(event, instance, "attend")
              }
              onOpenPeople={() => setTab("people")}
              onOpenEvents={() => setTab("events")}
            />
          )}

          {tab === "people" && (
            <PeoplePage
              users={filteredUsers}
              query={query}
              onQueryChange={setQuery}
              onAddPerson={() => setModal("user")}
            />
          )}

          {tab === "events" && (
            <EventsPage
              events={filteredEvents}
              query={query}
              onQueryChange={setQuery}
              onCreateEvent={() => setModal("event")}
              onAddDate={(event) => chooseAction(event, "instance")}
              onRegister={(event, instance) =>
                openInstanceAction(event, instance, "register")
              }
              onTakeAttendance={(event, instance) =>
                openInstanceAction(event, instance, "attend")
              }
              onReport={setReportEvent}
              onEdit={editEvent}
              onDelete={deleteEvent}
            />
          )}

          <footer className="work-footer">
            <span>
              Made for showing up <span className="footer-heart">♥</span>
            </span>
            <span>Attend workspace</span>
          </footer>
        </div>
      </main>

      {modal && (
        <Modal title={modalTitle} onClose={() => setModal(null)}>
          {modal === "user" && (
            <form onSubmit={handleAddUser}>
              <label>
                What should we call them?
                <input
                  name="name"
                  autoFocus
                  placeholder="e.g. Alex Morgan"
                  required
                  maxLength={100}
                />
              </label>
              <p className="form-hint">
                Names are kept unique in your workspace.
              </p>
              <FormActions
                busy={saving}
                onCancel={() => setModal(null)}
                label="Add to my circle"
              />
            </form>
          )}

          {(modal === "event" || modal === "edit-event") && (
            <form onSubmit={handleCreateEvent}>
              <label>
                Give it a name
                <input
                  name="name"
                  autoFocus
                  placeholder="e.g. Sunday supper"
                  required
                  maxLength={200}
                  defaultValue={modal === "edit-event" ? activeEvent?.name : ""}
                />
              </label>
              <label>
                A little detail
                <textarea
                  name="details"
                  placeholder="What are you gathering for?"
                  rows={3}
                  defaultValue={modal === "edit-event" ? activeEvent?.details : ""}
                />
              </label>
              <label>
                Event image (optional)
                <input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp" />
              </label>
              {modal === "edit-event" && activeEvent?.imageUrl && (
                <img className="event-image-preview" src={activeEvent.imageUrl} alt={`${activeEvent.name} event`} />
              )}
              <VisibilityToggle
                key={modal === "edit-event" ? activeEvent?._id : "new-event"}
                defaultPublic={modal === "edit-event" ? activeEvent?.visibility === "public" : true}
              />
              <FormActions
                busy={saving}
                onCancel={() => setModal(null)}
                label={modal === "edit-event" ? "Save changes" : "Create event"}
              />
            </form>
          )}

          {modal === "instance" && activeEvent && (
            <form onSubmit={handleAddInstance}>
              <div className="modal-context">
                <CalendarDays size={16} /> {activeEvent.name}
              </div>
              <label>
                When are you getting together?
                <input
                  type="datetime-local"
                  name="date"
                  autoFocus
                  required
                />
              </label>
              <FormActions
                busy={saving}
                onCancel={() => setModal(null)}
                label="Add date"
              />
            </form>
          )}

          {(modal === "register" || modal === "attend") &&
            activeEvent &&
            activeInstance && (
              <PeoplePicker
                key={`${modal}-${activeInstance._id}`}
                users={users}
                selected={
                  modal === "register"
                    ? activeInstance.registeredUserIds
                    : activeInstance.attendanceUserIds
                }
                eligible={
                  modal === "attend"
                    ? activeInstance.registeredUserIds
                    : undefined
                }
                mode={modal}
                eventName={activeEvent.name}
                date={activeInstance.date}
                saving={saving}
                onCancel={() => setModal(null)}
                onSave={(userIds) =>
                  void save(
                    () =>
                      request(
                        `/events/${activeEvent._id}/instances/${activeInstance._id}/${modal}`,
                        {
                          method: "POST",
                          body: JSON.stringify({ userIds }),
                        },
                      ),
                    modal === "register"
                      ? "People registered for the event"
                      : "Attendance saved — thanks for showing up",
                  )
                }
              />
            )}
        </Modal>
      )}

      {reportEvent && (
        <AttendanceReport
          event={reportEvent}
          users={users}
          onClose={() => setReportEvent(null)}
        />
      )}
    </div>
  );
}

function VisibilityToggle({ defaultPublic }: { defaultPublic: boolean }) {
  const [isPublic, setIsPublic] = useState(defaultPublic);

  return (
    <div className="visibility-control">
      <button
        className={`visibility-switch${isPublic ? " is-public" : ""}`}
        type="button"
        role="switch"
        aria-checked={isPublic}
        aria-label="Public event"
        onClick={() => setIsPublic((current) => !current)}
      >
        <span />
      </button>
      <div>
        <b>{isPublic ? "Public event" : "Private event"}</b>
        <small>{isPublic ? "Anyone can find and register" : "Only you can see and manage it"}</small>
      </div>
      <input type="hidden" name="visibility" value={isPublic ? "public" : "private"} />
    </div>
  );
}

function getModalTitle(
  modal: "user" | "event" | "edit-event" | "instance" | "register" | "attend" | null,
) {
  switch (modal) {
    case "user":
      return "Add someone to your circle";
    case "event":
      return "Create an event";
    case "edit-event":
      return "Edit event";
    case "instance":
      return "Add a date";
    case "register":
      return "Register people";
    case "attend":
      return "Take attendance";
    default:
      return "";
  }
}

type WorkspaceSidebarProps = {
  tab: Tab;
  userCount: number;
  eventCount: number;
  accountName: string;
  onChangeTab: (tab: Tab) => void;
  onSignOut: () => void;
};

function WorkspaceSidebar({
  tab,
  userCount,
  eventCount,
  accountName,
  onChangeTab,
  onSignOut,
}: WorkspaceSidebarProps) {
  return (
    <aside className="sidebar">
      <Link className="brand side-brand" href="/">
        <span className="brand-mark">
          <CheckCheck size={18} />
        </span>
        attend<span className="brand-dot">.</span>
      </Link>

      <div className="workspace-picker">
        <span className="workspace-avatar">S</span>
        <span>
          <b>{accountName}</b>
          <small>Personal workspace</small>
        </span>
        <ChevronDown size={15} />
      </div>

      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav" aria-label="Workspace">
        <button
          className={tab === "overview" ? "active" : ""}
          onClick={() => onChangeTab("overview")}
        >
          <span className="side-nav-icon">
            <Sparkles size={17} />
          </span>
          Overview
        </button>
        <button
          className={tab === "people" ? "active" : ""}
          onClick={() => onChangeTab("people")}
        >
          <span className="side-nav-icon">
            <Users size={17} />
          </span>
          People
          <span className="nav-count">{userCount}</span>
        </button>
        <button
          className={tab === "events" ? "active" : ""}
          onClick={() => onChangeTab("events")}
        >
          <span className="side-nav-icon">
            <CalendarDays size={17} />
          </span>
          Events
          <span className="nav-count">{eventCount}</span>
        </button>
      </nav>

      <div className="side-bottom">
        <div className="help-card">
          <div className="help-mark">
            <CircleHelp size={17} />
          </div>
          <b>Here to help</b>
          <p>Your people and moments, all in one place.</p>
        </div>
        <Link href="/" className="side-footer">
          <ArrowLeft size={16} /> Back to home
        </Link>
        <div className="profile-row">
          <span className="profile-avatar">S</span>
          <span>
            <b>{accountName}</b>
            <small>Event creator</small>
          </span>
          <button className="text-button" onClick={onSignOut}>Sign out</button>
        </div>
      </div>
    </aside>
  );
}

function WorkspaceHeader({
  tab,
  apiStatus,
  accountName,
  onSignOut,
}: {
  tab: Tab;
  apiStatus: ApiStatus;
  accountName: string;
  onSignOut: () => void;
}) {
  const tabLabel = tab[0].toUpperCase() + tab.slice(1);
  const statusLabel = {
    connected: "Connected to attend API",
    error: "API unavailable",
    checking: "Checking API…",
  }[apiStatus];

  return (
    <header className="work-header">
      <div className="breadcrumb">
        Workspace <span>/</span> <b>{tabLabel}</b>
      </div>
      <div className="header-right">
        <div className={`connection-state ${apiStatus}`}>
          <i /> {statusLabel}
        </div>
        <span className="header-divider" />
        <button className="icon-button" title="Help" aria-label="Help">
          <CircleHelp size={18} />
        </button>
        <button className="account-signout" onClick={onSignOut} aria-label={`Sign out ${accountName}`}>
          Sign out
        </button>
      </div>
    </header>
  );
}

type OverviewPageProps = {
  loading: boolean;
  users: User[];
  events: Event[];
  allInstances: Array<Instance & { event: Event }>;
  upcomingInstances: Array<Instance & { event: Event }>;
  thisWeekCount: number;
  onCreateEvent: () => void;
  onAddPerson: () => void;
  onAddDate: () => void;
  onManageAttendance: (event: Event, instance: Instance) => void;
  onOpenPeople: () => void;
  onOpenEvents: () => void;
};

function OverviewPage({
  loading,
  users,
  events,
  allInstances,
  upcomingInstances,
  thisWeekCount,
  onCreateEvent,
  onAddPerson,
  onAddDate,
  onManageAttendance,
  onOpenPeople,
  onOpenEvents,
}: OverviewPageProps) {
  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">
            <span className="live-dot" /> YOUR WORKSPACE
          </div>
          <h1>
            Bring people
            <br />
            <em>together.</em>
          </h1>
          <p>Your people and events, in one place.</p>
        </div>
        <button className="button button-dark" onClick={onCreateEvent}>
          <Plus size={17} /> New event
        </button>
      </section>

      <section className="stat-grid">
        <StatCard
          title="People"
          value={loading ? "—" : users.length}
          caption="In your circle"
          icon={<Users size={17} />}
          iconClass="people-stat"
          dotClass="pink"
        />
        <StatCard
          title="Events"
          value={loading ? "—" : events.length}
          caption={`${allInstances.length} dates planned`}
          icon={<CalendarDays size={17} />}
          iconClass="events-stat"
          dotClass="lavender"
        />
        <StatCard
          title="This week"
          value={loading ? "—" : thisWeekCount}
          caption="Upcoming gatherings"
          icon={<Sparkles size={17} />}
          iconClass="week-stat"
          dotClass="green-dot"
          highlighted
        />
      </section>

      <section className="overview-grid">
        <UpcomingPanel
          instances={upcomingInstances}
          onOpenEvents={onOpenEvents}
          onManageAttendance={onManageAttendance}
          onCreateEvent={onCreateEvent}
        />
        <QuickActions
          onAddPerson={onAddPerson}
          onCreateEvent={onCreateEvent}
          onAddDate={onAddDate}
        />
      </section>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">YOUR COMMUNITY</span>
            <h2>People in your circle</h2>
          </div>
          <button className="text-button" onClick={onOpenPeople}>
            See everyone <ArrowRight size={15} />
          </button>
        </div>

        {users.length > 0 ? (
          <div className="people-strip">
            {users.slice(0, 8).map((user, index) => (
              <div className="person-chip" key={user._id}>
                <PersonAvatar user={user} index={index} />
                <span>{user.name}</span>
              </div>
            ))}
            {users.length > 8 && (
              <button className="more-people" onClick={onOpenPeople}>
                +{users.length - 8} more
              </button>
            )}
          </div>
        ) : (
          <EmptyState
            title="Your people are waiting"
            text="Add the first person to your community."
            action="Add someone"
            onClick={onAddPerson}
          />
        )}
      </section>
    </>
  );
}

function StatCard({
  title,
  value,
  caption,
  icon,
  iconClass,
  dotClass,
  highlighted = false,
}: {
  title: string;
  value: string | number;
  caption: string;
  icon: React.ReactNode;
  iconClass: string;
  dotClass: string;
  highlighted?: boolean;
}) {
  return (
    <div className={`stat-card${highlighted ? " highlight-stat" : ""}`}>
      <div className="stat-head">
        {title}
        <span className={`stat-icon ${iconClass}`}>{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        <span className={`stat-dot ${dotClass}`} /> {caption}
      </div>
    </div>
  );
}

function UpcomingPanel({
  instances,
  onOpenEvents,
  onManageAttendance,
  onCreateEvent,
}: {
  instances: Array<Instance & { event: Event }>;
  onOpenEvents: () => void;
  onManageAttendance: (event: Event, instance: Instance) => void;
  onCreateEvent: () => void;
}) {
  return (
    <div className="panel upcoming-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">ON THE CALENDAR</span>
          <h2>Upcoming gatherings</h2>
        </div>
        <button className="text-button" onClick={onOpenEvents}>
          All events <ArrowRight size={15} />
        </button>
      </div>

      {instances.length > 0 ? (
        instances.map((instance) => (
          <div className="gathering-row" key={instance._id}>
            <div className="date-tile">
              <b>{dateLabel(instance.date, { day: "2-digit" })}</b>
              <small>
                {dateLabel(instance.date, { month: "short" }).toUpperCase()}
              </small>
            </div>
            <div className="gathering-info">
              <b>{instance.event.name}</b>
              <span>
              {instance.event.details || "A moment to look forward to"}
              </span>
            </div>
            <div className="gathering-meta">
              <span>
                <Users size={14} /> {instance.registeredUserIds.length} coming
              </span>
              <span>
                <Clock3 size={14} />
                {dateLabel(instance.date, {
                  weekday: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <button
              className="row-menu"
              title="Manage attendance"
              aria-label={`Manage attendance for ${instance.event.name}`}
              onClick={() => onManageAttendance(instance.event, instance)}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        ))
      ) : (
        <EmptyState
          title="Your calendar is open"
          text="Add an event and give everyone something to look forward to."
          action="Create your first event"
          onClick={onCreateEvent}
        />
      )}
    </div>
  );
}

function QuickActions({
  onAddPerson,
  onCreateEvent,
  onAddDate,
}: {
  onAddPerson: () => void;
  onCreateEvent: () => void;
  onAddDate: () => void;
}) {
  return (
    <div className="panel quick-panel">
      <div className="eyebrow">QUICK ACTIONS</div>
      <h2>Start here</h2>
      <QuickAction
        icon={<Users size={17} />}
        iconClass="peach"
        label="Add a person"
        onClick={onAddPerson}
      />
      <QuickAction
        icon={<CalendarDays size={17} />}
        iconClass="lilac"
        label="New event"
        onClick={onCreateEvent}
      />
      <QuickAction
        icon={<Plus size={17} />}
        iconClass="green"
        label="Add a date"
        onClick={onAddDate}
      />
    </div>
  );
}

function QuickAction({
  icon,
  iconClass,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className="quick-action" onClick={onClick}>
      <span className={`quick-icon ${iconClass}`}>{icon}</span>
      <span>
        <b>{label}</b>
      </span>
      <ArrowRight size={16} />
    </button>
  );
}

function PersonAvatar({ user, index }: { user: User; index: number }) {
  return (
    <span className={`person-avatar tone-${index % 5}`}>
      {user.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

type PeoplePageProps = {
  users: User[];
  query: string;
  onQueryChange: (query: string) => void;
  onAddPerson: () => void;
};

function PeoplePage({
  users,
  query,
  onQueryChange,
  onAddPerson,
}: PeoplePageProps) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>People</h1>
        </div>
        <button className="button button-dark" onClick={onAddPerson}>
          <Plus size={17} /> Add person
        </button>
      </div>

      <div className="toolbar">
        <div className="search-field">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search people"
          />
        </div>
        <span className="result-count">
          {users.length} {users.length === 1 ? "person" : "people"}
        </span>
      </div>

      <div className="panel people-table">
        {users.length > 0 ? (
          users.map((user, index) => (
            <div className="person-row" key={user._id}>
              <PersonAvatar user={user} index={index} />
              <span className="person-name">{user.name}</span>
              <span className="member-label">
                <i /> In your circle
              </span>
            </div>
          ))
        ) : (
          <EmptyState
            title={query ? "No one by that name" : "Your circle starts here"}
            text={query ? "Try another name." : "Add your first person."}
            action={query ? undefined : "Add person"}
            onClick={onAddPerson}
          />
        )}
      </div>
    </>
  );
}

type EventsPageProps = {
  events: Event[];
  query: string;
  onQueryChange: (query: string) => void;
  onCreateEvent: () => void;
  onAddDate: (event: Event) => void;
  onRegister: (event: Event, instance: Instance) => void;
  onTakeAttendance: (event: Event, instance: Instance) => void;
  onReport: (event: Event) => void;
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
};

function EventsPage({
  events,
  query,
  onQueryChange,
  onCreateEvent,
  onAddDate,
  onRegister,
  onTakeAttendance,
  onReport,
  onEdit,
  onDelete,
}: EventsPageProps) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Events</h1>
        </div>
        <button className="button button-dark" onClick={onCreateEvent}>
          <Plus size={17} /> New event
        </button>
      </div>

      <div className="toolbar">
        <div className="search-field">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search events"
          />
        </div>
        <span className="result-count">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      <div className="event-list">
        {events.length > 0 ? (
          events.map((event) => (
            <EventCard
              key={event._id}
              event={event}
              onAddDate={onAddDate}
              onRegister={onRegister}
              onTakeAttendance={onTakeAttendance}
              onReport={onReport}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        ) : (
          <div className="panel">
            <EmptyState
              title={query ? "No matching events" : "No events yet"}
              text={query ? "Try another search." : "Create your first event."}
              action={query ? undefined : "New event"}
              onClick={onCreateEvent}
            />
          </div>
        )}
      </div>
    </>
  );
}

function EventCard({
  event,
  onAddDate,
  onRegister,
  onTakeAttendance,
  onReport,
  onEdit,
  onDelete,
}: {
  event: Event;
  onAddDate: (event: Event) => void;
  onRegister: (event: Event, instance: Instance) => void;
  onTakeAttendance: (event: Event, instance: Instance) => void;
  onReport: (event: Event) => void;
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
}) {
  const instances = [...event.instances].sort(
    (a, b) => +new Date(a.date) - +new Date(b.date),
  );

  return (
    <article className="panel event-card">
      <div className="event-card-top">
        {event.imageUrl ? (
          <img className="event-card-image" src={event.imageUrl} alt="" />
        ) : (
          <span className="event-card-icon">
            <CalendarDays size={20} />
          </span>
        )}
        <div className="event-title">
          <h2>{event.name}</h2>
          <p>{event.details || "A moment to look forward to"}</p>
          <span className="event-visibility">{event.visibility || "private"}</span>
        </div>
        <span className="instance-count">
          {event.instances.length} {event.instances.length === 1 ? "date" : "dates"}
        </span>
        <div className="event-card-actions">
          <button className="icon-action" title="Edit event" aria-label="Edit event" onClick={() => onEdit(event)}>
            <Pencil size={17} />
          </button>
          <button className="icon-action danger" title="Delete event" aria-label="Delete event" onClick={() => onDelete(event)}>
            <Trash2 size={17} />
          </button>
          <button
            className="icon-action"
            title="Add event date"
            aria-label="Add event date"
            onClick={() => onAddDate(event)}
          >
            <Plus size={18} />
          </button>
          <button
            className="icon-action"
            title="Export attendance report"
            aria-label="Export attendance report"
            onClick={() => onReport(event)}
          >
            <FileSpreadsheet size={17} />
          </button>
        </div>
      </div>

      {instances.length > 0 ? (
        <div className="instance-list">
          {instances.map((instance) => (
            <div className="instance-row" key={instance._id}>
              <span className="instance-date">
                <CalendarDays size={15} />
                {dateLabel(instance.date, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
              <span className="instance-stat">
                <Users size={14} /> {instance.registeredUserIds.length} registered
              </span>
              <span className="instance-stat">
                <Check size={14} /> {instance.attendanceUserIds.length} attended
              </span>
              <div className="instance-actions">
                <button title="Register people" aria-label={`Register people for ${event.name}`} onClick={() => onRegister(event, instance)}>
                  <UserPlus size={16} />
                </button>
                <button title="Take attendance" aria-label={`Take attendance for ${event.name}`} onClick={() => onTakeAttendance(event, instance)}>
                  <ClipboardCheck size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-instances">
          No dates yet.
          <button onClick={() => onAddDate(event)}>
            Add date <ArrowRight size={14} />
          </button>
        </div>
      )}
    </article>
  );
}
