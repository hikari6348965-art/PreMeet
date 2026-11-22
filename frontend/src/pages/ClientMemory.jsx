import { createPortal } from "react-dom";
import { useEffect, useState, useMemo } from "react";
import { api, formatApiErrorDetail } from "../lib/api";
import { Card } from "../components/ui-helpers";
import { toast } from "sonner";
import {
  Search, Plus, Users, Loader2, X, StickyNote, Building2, Mail, AlertTriangle, Upload,
  CalendarDays, ArrowRight, FileText,
} from "lucide-react";
import "../../styles/client-memory.css";

export default function ClientMemory() {
  const [contacts, setContacts] = useState(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", title: "", company: "", notes: "", preferences: "" });
  const [noteForm, setNoteForm] = useState({ title: "", content: "" });

  const load = () => api.get("/contacts").then(({ data }) => setContacts(data));
  useEffect(() => { load(); }, []);

  const openContact = async (c) => {
    setSelected(c); setDetail(null);
    const { data } = await api.get(`/contacts/${c.id}`);
    setDetail(data);
  };

  const filtered = useMemo(() => {
    if (!contacts) return [];
    const q = query.toLowerCase();
    return contacts.filter((c) => c.name.toLowerCase().includes(q) || (c.company || "").toLowerCase().includes(q));
  }, [contacts, query]);

  const addContact = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post("/contacts", { ...form, preferences: form.preferences.split(",").map((s) => s.trim()).filter(Boolean) });
      toast.success("Contact added");
      setShowAdd(false);
      setForm({ name: "", email: "", title: "", company: "", notes: "", preferences: "" });
      load();
    } catch (err) { toast.error(formatApiErrorDetail(err.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  const addNote = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post("/notes", { ...noteForm, contact_id: selected.id, source_type: "manual" });
      toast.success("Note added");
      setShowNote(false); setNoteForm({ title: "", content: "" });
      openContact(selected);
    } catch (err) { toast.error(formatApiErrorDetail(err.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  const uploadNote = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api.post(`/notes/upload?contact_id=${selected.id}`, fd);
      toast.success("Document imported");
      openContact(selected);
    } catch (err) { toast.error(formatApiErrorDetail(err.response?.data?.detail)); }
  };

  if (!contacts) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div data-testid="client-memory-page" className="client-memory-page">
      <section className="client-memory-hero">
        <div className="client-memory-hero-copy">
          <span className="client-memory-eyebrow">Relationship hub</span>
          <h1>Client Memory</h1>
          <p>Your notes, commitments, and meeting history—kept in one clear profile.</p>
        </div>
        <div className="client-memory-hero-actions">
          <div className="client-memory-summary">
            <strong>{contacts.length}</strong>
            <span>{contacts.length === 1 ? "Contact" : "Contacts"}</span>
          </div>
          <button onClick={() => setShowAdd(true)} data-testid="add-contact-button" className="client-add-button">
            <Plus className="h-4 w-4" /> Add contact
          </button>
        </div>
        <div className="client-memory-orbit" aria-hidden="true" />
      </section>

      <div className="client-memory-layout">
        <aside className="client-directory">
          <div className="client-search-wrap">
            <Search className="h-4 w-4" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} data-testid="client-search-input"
              placeholder="Search contacts or companies…"
              aria-label="Search contacts or companies" />
          </div>
          {filtered.length === 0 ? (
            <Card className="client-directory-empty">
              <Users className="h-7 w-7" />
              <p>{contacts.length === 0 ? "No contacts yet" : "No contacts found"}</p>
            </Card>
          ) : (
            <div className="client-directory-list">
              {filtered.map((c, index) => (
                <button key={c.id} onClick={() => openContact(c)} data-testid={`contact-item-${c.id}`}
                  className={`client-contact-row ${selected?.id === c.id ? "active" : ""}`}
                  style={{ "--contact-delay": `${Math.min(index * 55, 220)}ms` }}>
                  <div className="client-avatar">{c.name.charAt(0).toUpperCase()}</div>
                  <div className="client-contact-copy">
                    <p>{c.name}</p>
                    <span>{[c.title, c.company].filter(Boolean).join(" · ") || "No details"}</span>
                  </div>
                  <ArrowRight className="client-contact-arrow h-4 w-4" />
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="client-profile">
          {!selected ? (
            <Card className="client-profile-empty">
              <div className="client-profile-empty-icon"><Users className="h-8 w-8" /></div>
              <p>Select a contact</p>
              <span>View their full memory profile.</span>
            </Card>
          ) : !detail ? (
            <div className="client-profile-loading"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <Card className="client-profile-card" data-testid="contact-detail">
              <header className="client-profile-header">
                <div className="client-profile-avatar">{detail.contact.name.charAt(0).toUpperCase()}</div>
                <div className="client-profile-heading">
                  <h2>{detail.contact.name}</h2>
                  {detail.contact.title && <p>{detail.contact.title}</p>}
                  <div className="client-profile-meta">
                    {detail.contact.company && <span><Building2 className="h-4 w-4" />{detail.contact.company}</span>}
                    {detail.contact.email && <span><Mail className="h-4 w-4" />{detail.contact.email}</span>}
                  </div>
                </div>
              </header>

              {detail.contact.preferences?.length > 0 && (
                <div className="client-preferences">
                  {detail.contact.preferences.map((p, i) => <span key={i}>{p}</span>)}
                </div>
              )}

              <div className="client-profile-stats">
                <Stat icon={StickyNote} label="Notes" value={detail.notes.length} tone="blue" />
                <Stat icon={AlertTriangle} label="Commitments" value={detail.commitments.length} tone="amber" />
                <Stat icon={CalendarDays} label="Meetings" value={detail.meetings.length} tone="violet" />
              </div>

              <section className="client-section">
                <div className="client-section-heading">
                  <h3><StickyNote className="h-4 w-4" /> Notes</h3>
                  <div className="client-section-actions">
                    <label className="client-import-button" data-testid="import-note-label">
                      <Upload className="h-3.5 w-3.5" /> Import
                      <input type="file" accept=".txt,.md,.csv" className="hidden" onChange={uploadNote} data-testid="import-note-input" />
                    </label>
                    <button onClick={() => setShowNote(true)} data-testid="add-note-button" className="client-note-button">
                      <Plus className="h-3.5 w-3.5" /> Note
                    </button>
                  </div>
                </div>
                <div className="client-note-list">
                  {detail.notes.length === 0 ? (
                    <div className="client-section-empty"><FileText className="h-5 w-5" /><p>No notes yet.</p></div>
                  ) : detail.notes.map((n) => (
                    <article key={n.id} className="client-note">
                      <div className="client-note-heading">
                        <p>{n.title}</p>
                        <span>{n.source_type}</span>
                      </div>
                      <p className="client-note-content">{n.content}</p>
                    </article>
                  ))}
                </div>
              </section>

              {detail.commitments.length > 0 && (
                <section className="client-section client-commitments">
                  <div className="client-section-heading">
                    <h3><AlertTriangle className="h-4 w-4" /> Commitments</h3>
                  </div>
                  <div className="client-commitment-list">
                    {detail.commitments.map((c) => (
                      <div key={c.id} className="client-commitment">
                        <span className={c.status === "overdue" ? "overdue" : ""} />
                        <div>
                          <p>{c.description}</p>
                          <small>{c.source_label}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </Card>
          )}
        </main>
      </div>

      {showAdd && (
        <Modal title="Add contact" onClose={() => setShowAdd(false)}>
          <form onSubmit={addContact} className="space-y-4">
            <Inp label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required testid="contact-name-input" />
            <div className="grid grid-cols-2 gap-4">
              <Inp label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
              <Inp label="Company" value={form.company} onChange={(v) => setForm({ ...form, company: v })} />
            </div>
            <Inp label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
            <Inp label="Preferences (comma separated)" value={form.preferences} onChange={(v) => setForm({ ...form, preferences: v })} />
            <Inp label="Notes" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} />
            <SubmitBtn saving={saving} label="Save contact" testid="save-contact-button" />
          </form>
        </Modal>
      )}

      {showNote && (
        <Modal title="Add note" onClose={() => setShowNote(false)}>
          <form onSubmit={addNote} className="space-y-4">
            <Inp label="Title" value={noteForm.title} onChange={(v) => setNoteForm({ ...noteForm, title: v })} required testid="note-title-input" />
            <div>
              <label className="text-sm font-medium">Content</label>
              <textarea required rows={5} value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} data-testid="note-content-input"
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition" />
            </div>
            <SubmitBtn saving={saving} label="Save note" testid="save-note-button" />
          </form>
        </Modal>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className={`client-profile-stat client-profile-stat-${tone}`}>
      <div><Icon className="h-4 w-4" /></div>
      <p>{value}</p>
      <span>{label}</span>
    </div>
  );
}
function Modal({ title, onClose, children }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="client-memory-modal">
      <div className="client-modal-backdrop fixed inset-0 bg-black/40" onClick={onClose} />
      <Card className="client-modal-card relative w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto overscroll-contain">
        <div className="client-modal-heading"><h2>{title}</h2><button onClick={onClose} data-testid="client-memory-modal-close"><X className="h-5 w-5" /></button></div>
        {children}
      </Card>
    </div>,
    document.body,
  );
}
function Inp({ label, value, onChange, required, testid }) {
  return (
    <div><label className="text-sm font-medium">{label}</label>
      <input value={value} required={required} data-testid={testid || `contact-${label.toLowerCase().replace(/[^a-z]+/g, "-")}-input`} onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition" />
    </div>
  );
}
function SubmitBtn({ saving, label, testid }) {
  return (
    <button type="submit" disabled={saving} data-testid={testid}
      className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition active:scale-[0.98] disabled:opacity-60">
      {saving && <Loader2 className="h-4 w-4 animate-spin" />} {label}
    </button>
  );
}
