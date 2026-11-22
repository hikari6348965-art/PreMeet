import { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "../lib/api";
import { Card, StatusBadge } from "../components/ui-helpers";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Save, UserRound, SlidersHorizontal, Mail, Sparkles, CreditCard, ArrowRight, Check } from "lucide-react";
import "../../styles/settings.css";

const field = "settings-field";

function Select({ label, value, onChange, options, testid }) {
  return (
    <label className="settings-control">
      <span>{label}</span>
      <select className={field} value={value || ""} onChange={(e) => onChange(e.target.value)} data-testid={testid}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function Toggle({ label, checked, onChange, testid }) {
  return (
    <label className="settings-toggle">
      <span>
        <strong>{label}</strong>
        <small>{label.includes("Email") ? "Get notified when preparation is ready." : "Prepare briefs automatically for upcoming meetings."}</small>
      </span>
      <input type="checkbox" checked={!!checked}
        onChange={(e) => onChange(e.target.checked)} data-testid={testid} />
      <span className="settings-toggle-track" aria-hidden="true"><span /></span>
    </label>
  );
}

function PlanCard({ usage }) {
  if (!usage) return null;
  const used = usage.usage?.briefs_generated ?? 0;
  const allowance = usage.plan?.brief_allowance ?? 0;
  const pct = allowance ? Math.min(100, Math.round((used / allowance) * 100)) : 0;
  return (
    <Card className="settings-plan-card" data-testid="settings-plan-card">
      <div className="settings-plan-heading">
        <h2><CreditCard className="h-4 w-4" /> Plan &amp; usage</h2>
        {usage.subscription?.provider === "test_mode" ? <StatusBadge status="test_mode" /> : <StatusBadge status="active" />}
      </div>
      <p className="settings-plan-name" data-testid="settings-plan-name">{usage.plan?.name || "Free"}</p>
      <p className="settings-usage-text" data-testid="settings-usage-text">{used} of {allowance} briefs used this month</p>
      <div className="settings-usage-bar">
        <div style={{ width: `${pct}%` }} />
      </div>
      <Link to="/app/billing" data-testid="settings-manage-billing"
        className="settings-plan-button"><span>Manage plan</span><ArrowRight className="h-4 w-4" /></Link>
    </Card>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const [pref, setPref] = useState(null);
  const [usage, setUsage] = useState(null);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState(false);

  useEffect(() => {
    api.get("/preferences").then(({ data }) => setPref(data)).catch(() => setError(true));
    api.get("/usage").then(({ data }) => setUsage(data)).catch(() => { });
  }, []);

  const set = (k) => (v) => setPref((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const { id, user_id, updated_at, ...body } = pref;
      const { data } = await api.put("/preferences", { ...body, brief_lead_minutes: Number(body.brief_lead_minutes) || 60 });
      setPref(data);
      toast.success("Preferences saved");
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  if (error) return <p className="py-20 text-center text-muted-foreground" data-testid="settings-error">Couldn't load your settings. Please refresh.</p>;
  if (!pref) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div data-testid="settings-page" className="settings-page">
      <section className="settings-hero">
        <div className="settings-hero-copy">
          <span className="settings-eyebrow">Workspace</span>
          <h1>Settings</h1>
          <p>Tune how your briefs are written and delivered.</p>
        </div>
        <div className="settings-hero-badge"><SlidersHorizontal className="h-4 w-4" /> Preferences</div>
        <div className="settings-hero-orbit" aria-hidden="true" />
      </section>

      <div className="settings-layout">
        <div className="settings-main">
          <Card className="settings-section-card settings-account-card">
            <div className="settings-section-heading">
              <div className="settings-section-icon"><UserRound className="h-4 w-4" /></div>
              <div><span>Profile</span><h2>Account</h2></div>
            </div>
            <div className="settings-account-grid">
              <div><p>Name</p><strong data-testid="settings-user-name">{user?.name}</strong></div>
              <div><p>Email</p><strong data-testid="settings-user-email">{user?.email}</strong></div>
            </div>
          </Card>
          <Card className="settings-section-card settings-preferences-card">
            <div className="settings-section-heading">
              <div className="settings-section-icon settings-section-icon-spark"><Sparkles className="h-4 w-4" /></div>
              <div><span>Briefs</span><h2>Brief preferences</h2></div>
            </div>
            <div className="settings-preference-grid">
              <Select label="Tone" value={pref.tone} onChange={set("tone")} testid="settings-tone-select"
                options={[["professional", "Professional"], ["concise", "Concise & punchy"], ["warm", "Warm & personable"]]} />
              <Select label="Detail level" value={pref.detail_level} onChange={set("detail_level")} testid="settings-detail-select"
                options={[["brief", "Brief"], ["balanced", "Balanced"], ["detailed", "Detailed"]]} />
              <label className="settings-control">
                <span>Prepare brief (minutes before)</span>
                <input type="number" min={5} className={field} value={pref.brief_lead_minutes ?? 60}
                  onChange={(e) => set("brief_lead_minutes")(e.target.value)} data-testid="settings-lead-minutes-input" />
              </label>
              <label className="settings-control">
                <span>Default objective</span>
                <input className={field} value={pref.default_objective || ""}
                  onChange={(e) => set("default_objective")(e.target.value)} data-testid="settings-objective-input" />
              </label>
            </div>
            <div className="settings-notifications">
              <Toggle label="Email me when a brief is ready" checked={pref.email_notifications} onChange={set("email_notifications")} testid="settings-email-toggle" />
              <Toggle label="Auto-generate briefs for upcoming meetings" checked={pref.auto_generate} onChange={set("auto_generate")} testid="settings-auto-toggle" />
            </div>
            <div className="settings-save-row">
              <span><Check className="h-3.5 w-3.5" /> Changes apply to future briefs</span>
              <button onClick={save} disabled={saving} data-testid="settings-save-btn" className="settings-save-button">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save preferences
              </button>
            </div>
          </Card>
        </div>
        <PlanCard usage={usage} />
      </div>
    </div>
  );
}
