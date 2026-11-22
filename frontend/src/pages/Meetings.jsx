import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiErrorDetail } from "../lib/api";
import { Card, StatusBadge, formatDateTime, meetingTypeLabel, MEETING_TYPES } from "../components/ui-helpers";
import { toast } from "sonner";
import { Plus, Loader2, CalendarClock, X, ArrowRight, Search, SlidersHorizontal, Building2, Clock3 } from "lucide-react";
import "../../styles/meetings.css";

export default function Meetings() {
  const [meetings, setMeetings] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({
    title: "", meeting_type: "discovery", start_time: "", objective: "", attendees: "", contact_id: "", company: "",
  });

  const load = () => api.get("/meetings").then(({ data }) => setMeetings(data));
  useEffect(() => { load(); api.get("/contacts").then(({ data }) => setContacts(data)); }, []);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const startTime = new Date(form.start_time);
      if (Number.isNaN(startTime.getTime())) {
        throw new Error("Please choose a valid start time.");
      }
      const payload = {
        ...form,
        start_time: startTime.toISOString(),
        attendees: form.attendees.split(",").map((s) => s.trim()).filter(Boolean),
        contact_id: form.contact_id || null,
      };
      await api.post("/meetings", payload);
      toast.success("Meeting added");
      setShowModal(false);
      setForm({ title: "", meeting_type: "discovery", start_time: "", objective: "", attendees: "", contact_id: "", company: "" });
      load();
    } catch (err) {
      toast.error(err?.message || formatApiErrorDetail(err.response?.data?.detail));
    } finally { setSaving(false); }
  };

  if (!meetings) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const now = Date.now();
  const normalizedQuery = typeof query === "string" ? query.trim().toLowerCase() : "";
  const visibleMeetings = meetings
    .filter((meeting) => {
      const searchText = `${meeting.title} ${meeting.company || ""} ${meetingTypeLabel(meeting.meeting_type)}`.toLowerCase();
      const matchesQuery = searchText.includes(normalizedQuery);
      const startTimestamp = new Date(meeting.start_time).getTime();
      const isPast = Number.isFinite(startTimestamp) && startTimestamp < now;
      const matchesFilter =
        filter === "all" ||
        (filter === "upcoming" && !isPast) ||
        (filter === "past" && isPast);
      return matchesQuery && matchesFilter;
    })
    .sort((a, b) => {
      const aTime = new Date(a.start_time).getTime();
      const bTime = new Date(b.start_time).getTime();
      return (Number.isFinite(aTime) ? aTime : 0) - (Number.isFinite(bTime) ? bTime : 0);
    });
  const upcomingCount = meetings.filter((meeting) => {
    const startTimestamp = new Date(meeting.start_time).getTime();
    return Number.isFinite(startTimestamp) && startTimestamp >= now;
  }).length;
  const briefsCount = meetings.filter((meeting) => meeting.brief_id).length;

  return (
    <div data-testid="meetings-page" className="meetings-page">
      <section className="meetings-hero">
        <div className="meetings-hero-copy">
          <span className="meetings-eyebrow">Schedule</span>
          <h1>Meetings</h1>
          <p>Plan, prepare, and revisit every conversation.</p>
        </div>
        <div className="meetings-hero-actions">
          <div className="meetings-summary">
            <div><strong>{upcomingCount}</strong><span>Upcoming</span></div>
            <div><strong>{briefsCount}</strong><span>Briefs</span></div>
          </div>
          <button onClick={() => setShowModal(true)} data-testid="add-meeting-button" className="meetings-add-button">
            <Plus className="h-4 w-4" /> Add meeting
          </button>
        </div>
        <div className="meetings-hero-orbit" aria-hidden="true" />
      </section>

      <div className="meetings-toolbar">
        <label className="meetings-search">
          <Search className="h-4 w-4" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search meetings"
            aria-label="Search meetings"
          />
        </label>
        <div className="meetings-filters" role="group" aria-label="Filter meetings">
          <SlidersHorizontal className="h-4 w-4" />
          {[
            ["all", "All"],
            ["upcoming", "Upcoming"],
            ["past", "Past"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleMeetings.length === 0 ? (
        <Card className="meetings-empty p-12 text-center">
          <div className="meetings-empty-icon"><CalendarClock className="h-7 w-7" /></div>
          <p className="mt-4 font-semibold">{meetings.length === 0 ? "No meetings yet" : "No meetings found"}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {meetings.length === 0 ? "Add a meeting to generate your first brief." : "Try a different search or filter."}
          </p>
          {meetings.length === 0 && (
            <button onClick={() => setShowModal(true)} className="meetings-empty-button">
              <Plus className="h-4 w-4" /> Add meeting
            </button>
          )}
        </Card>
      ) : (
        <div className="meetings-grid">
          {visibleMeetings.map((m, index) => (
            <Link key={m.id} to={`/app/meetings/${m.id}`} data-testid={`meeting-card-${m.id}`}
              className="meeting-card"
              style={{ "--meeting-delay": `${Math.min(index * 65, 260)}ms` }}>
              <div className="meeting-card-top">
                <span className="meeting-type">{meetingTypeLabel(m.meeting_type)}</span>
                <StatusBadge status={m.status} />
              </div>
              <h3>{m.title}</h3>
              <div className="meeting-company">
                <Building2 className="h-3.5 w-3.5" />
                <span>{m.company || "No company"}</span>
              </div>
              <div className="meeting-card-footer">
                <span className="meeting-time"><Clock3 className="h-3.5 w-3.5" />{formatDateTime(m.start_time)}</span>
                <span className="meeting-action">
                  {m.brief_id ? "View brief" : "Prepare"} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="add-meeting-modal">
          <div className="add-meeting-modal-backdrop fixed inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <Card className="add-meeting-modal-card relative w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-lg">Add a meeting</h2>
              <button onClick={() => setShowModal(false)} data-testid="add-meeting-close" className="p-1 text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={create} className="space-y-4">
              <Field label="Title">
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="meeting-title-input"
                  className="input" placeholder="e.g. Quarterly review with Acme" />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Type">
                  <select value={form.meeting_type} onChange={(e) => setForm({ ...form, meeting_type: e.target.value })} data-testid="meeting-type-select" className="input">
                    {MEETING_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </Field>
                <Field label="Start time">
                  <input type="datetime-local" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} data-testid="meeting-time-input" className="input" />
                </Field>
              </div>
              <Field label="Link to client (optional)">
                <select value={form.contact_id} onChange={(e) => {
                  const c = contacts.find((x) => x.id === e.target.value);
                  setForm({ ...form, contact_id: e.target.value, company: c?.company || form.company, attendees: c?.name || form.attendees });
                }} data-testid="meeting-contact-select" className="input">
                  <option value="">No linked contact</option>
                  {contacts.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.company}</option>)}
                </select>
              </Field>
              <Field label="Company (optional)">
                <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="input" placeholder="Acme Inc." />
              </Field>
              <Field label="Attendees (comma separated)">
                <input value={form.attendees} onChange={(e) => setForm({ ...form, attendees: e.target.value })} className="input" placeholder="Names, separated by commas" data-testid="meeting-attendees-input" />
              </Field>
              <Field label="Objective (optional)">
                <input value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} data-testid="meeting-objective-input" className="input" placeholder="What do you want to achieve?" />
              </Field>
              <button type="submit" disabled={saving} data-testid="save-meeting-button"
                className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition active:scale-[0.98] disabled:opacity-60">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save meeting
              </button>
            </form>
          </Card>
        </div>,
        document.body,
      )}
      <style>{`.input{margin-top:.375rem;width:100%;height:2.75rem;padding:0 .875rem;border-radius:.5rem;border:1px solid hsl(var(--input));background:hsl(var(--card));font-size:.875rem}.input:focus{outline:none;border-color:hsl(var(--primary));box-shadow:0 0 0 2px hsl(var(--ring)/.3)}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      {children}
    </div>
  )
}
