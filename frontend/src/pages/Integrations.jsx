import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, formatApiErrorDetail } from "../lib/api";
import { Card, StatusBadge, formatDateTime } from "../components/ui-helpers";
import { toast } from "sonner";
import { Loader2, CalendarClock, Database, StickyNote, Mail, Plug, RefreshCw, AlertTriangle } from "lucide-react";
import "../../styles/integrations.css";

const icons = { calendar: CalendarClock, crm: Database, notes: StickyNote, email: Mail };
const GOOGLE = ["google_calendar", "gmail"];
const RESULT = {
  connected: ["success", "Google account connected"], denied: ["error", "Google access was not granted"],
  expired: ["error", "That connection attempt expired. Please try again."], error: ["error", "Couldn't connect Google. Please try again."],
};

function IntegrationCard({ r, busy, onConnect, onDisconnect, onSync, category, index }) {
  const status = r.status === "connected" ? "connected" : "not_connected";
  const Icon = icons[category] || Plug;
  const btn = "integration-action h-9 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60";
  const initial = r.name?.trim()?.charAt(0) || "?";
  return (
    <Card
      className={`integration-card integration-card-${category} ${status === "connected" ? "is-connected" : ""}`}
      data-testid={`integration-${r.provider}`}
      style={{ "--card-delay": `${Math.min(index * 70, 280)}ms` }}
    >
      <div className="integration-card-glow" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="integration-provider-icon" aria-hidden="true">
            {initial}
            <Icon className="integration-provider-category-icon" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-[15px] leading-tight">{r.name}</p>
            <p className="text-xs text-muted-foreground mt-1 truncate max-w-[220px]">
              {r.account ? r.account : r.requires_oauth ? "OAuth · read-only" : "Available now"}
            </p>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>
      {(r.last_synced_at || r.error) && (
        <div className="mt-4 min-h-5">
          {r.last_synced_at && <p className="text-xs text-muted-foreground" data-testid={`last-synced-${r.provider}`}>Synced {formatDateTime(r.last_synced_at)}</p>}
          {r.error && <p className="text-xs text-destructive">{r.error}</p>}
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {r.status === "connected" ? (
          <>
            {r.provider === "google_calendar" && (
              <button onClick={onSync} disabled={busy} data-testid="sync-google-calendar" className={`${btn} integration-action-primary`}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Import meetings
              </button>
            )}
            <button onClick={onDisconnect} disabled={busy} data-testid={`disconnect-${r.provider}`} className={`${btn} integration-action-secondary`}>
              Disconnect
            </button>
          </>
        ) : (
          <button onClick={onConnect} disabled={busy} data-testid={`connect-${r.provider}`} className={`${btn} integration-action-primary w-full sm:w-auto`}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Connect
          </button>
        )}
      </div>
    </Card>
  );
}

export default function Integrations() {
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState("");
  const [params, setParams] = useSearchParams();

  const load = () => api.get("/integrations").then(({ data }) => setRows(data));
  useEffect(() => { load().catch(() => toast.error("Couldn't load integrations")); }, []);
  const shown = useRef("");
  
  useEffect(() => {
    const g = params.get("google");
    if (g && RESULT[g] && shown.current !== g) {
      shown.current = g;
      toast[RESULT[g][0]](RESULT[g][1]);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const run = async (provider, fn) => {
    setBusy(provider);
    try {
      await fn();
    }
    catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
    finally {
      setBusy("");
    }
  };

  const connect = (p) => run(p, async () => {
    const { data } = await api.post(`/integrations/${p}/connect`);
    if (data.status == "rejected") {
      // reroute to the billing page
      window.location.href = "https://www.premeet.ink/app/billing";
      return;
    }
    else {
      if (data.authorization_url) {
        window.location.assign(data.authorization_url);
        return;
      }
      // When the authorization url is empty
      toast.success("Connected");
      await load();
    }
  });

  const disconnect = (p) => run(p, async () => {
    await api.post(`/integrations/${p}/disconnect`); await load();
    toast.success(GOOGLE.includes(p) ? "Google disconnected (Calendar and Gmail)" : "Disconnected");
  });

  const sync = () => run("google_calendar", async () => {
    const { data } = await api.post("/integrations/google/sync");
    toast.success(`Imported ${data.created} new and updated ${data.updated} meetings`); await load();
  });

  if (!rows) return (
    <div className="flex justify-center py-20">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );

  const labels = {
    calendar: "Calendar",
    crm: "CRM",
    notes: "Notes & documents",
    email: "Email",
    Contacts: "Contacts"
  };

  const uniqueRows = rows.filter((row, index, all) =>
    all.findIndex((item) => item.provider === row.provider) === index
  );
  const dedupedGrouped = uniqueRows.reduce((acc, r) => {
    (acc[r.category] = acc[r.category] || []).push(r);
    return acc;
  }, {});
  const connectedCount = uniqueRows.filter((r) => r.status === "connected").length;

  return (
    <div data-testid="integrations-page" className="integrations-page">
      <div className="integrations-hero">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Integrations</h1>
            <p className="mt-1.5 max-w-xl text-muted-foreground">Connect your tools with read-only access. One Google sign-in covers Calendar and Gmail.</p>
          </div>
          <div className="flex">
            <div className="integration-stat">
              <p className="text-2xl font-bold">{connectedCount}</p>
              <p className="text-xs text-muted-foreground">Connected</p>
            </div>
            <div className="integration-stat">
              <p className="text-2xl font-bold">{uniqueRows.length}</p>
              <p className="text-xs text-muted-foreground">Available</p>
            </div>
          </div>
        </div>
      </div>
      <aside className="integration-system-notice" role="alert" aria-label="Google OAuth verification notice">
        <div className="integration-system-notice-icon" aria-hidden="true">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="integration-system-notice-label">System notice</p>
          <p className="integration-system-notice-text">
            Dear Users, we're currently undergoing Google's OAuth verification process, so you may encounter an <strong>"Unverified App"</strong> warning when connecting your Google account. We're working to get this resolved as soon as possible. Thank you for your patience and understanding!
          </p>
        </div>
      </aside>
      <div>
        {["calendar", "email", "notes", "Contacts", "crm"].filter((c) => dedupedGrouped[c]).map((cat) => {
          const Icon = icons[cat] || Plug;
          return (
            <section key={cat} className="integration-section">
              <h2 className="integration-section-heading text-xs font-bold uppercase tracking-[0.14em]">
                <Icon className="h-4 w-4 text-primary" />
                {labels[cat]}
                <span className="ml-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] tracking-normal text-muted-foreground">
                  {dedupedGrouped[cat].length}
                </span>
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {dedupedGrouped[cat].map((r, index) => (
                  <IntegrationCard key={r.provider} r={r} category={cat} index={index} busy={busy === r.provider}
                    onConnect={() => connect(r.provider)} onDisconnect={() => disconnect(r.provider)} onSync={sync} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
