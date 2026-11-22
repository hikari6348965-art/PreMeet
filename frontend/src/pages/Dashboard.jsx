import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Card, StatusBadge, formatDateTime, meetingTypeLabel } from "../components/ui-helpers";
import { useAuth } from "../context/AuthContext";
import "../../styles/dashboard.css";
import {
  CalendarClock, ListChecks, FileText, Plug, ArrowRight, AlertTriangle,
  Loader2, TrendingUp, Sparkles,
} from "lucide-react";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const { user } = useAuth();

  useEffect(() => { api.get("/dashboard").then(({ data }) => setData(data)).catch(() => { }); }, []);

  if (!data) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const { usage, plan, upcoming_meetings, commitments, integrations, recent_briefs, stats } = data;
  const connectedCount = integrations.filter((i) => i.status === "connected").length;
  const pct = plan.brief_allowance ? Math.min(100, Math.round((usage.briefs_generated / plan.brief_allowance) * 100)) : 0;
  const firstName = (user?.name || "").trim().split(/\s+/)[0];

  const statCards = [
    { label: "Upcoming meetings", value: stats.upcoming_count, icon: CalendarClock, tone: "blue" },
    { label: "Open commitments", value: stats.open_commitments, icon: ListChecks, tone: "amber" },
    { label: "Briefs this month", value: usage.briefs_generated, icon: FileText, tone: "violet" },
    { label: "Connected integrations", value: connectedCount, icon: Plug, tone: "green" },
  ];

  return (
    <div data-testid="dashboard-page" className="dashboard-page">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <span className="dashboard-eyebrow">Your workspace</span>
          <h1>{firstName ? `Good to see you, ${firstName}` : "Good to see you"}</h1>
          <p>Here is what is ahead and what needs your attention.</p>
        </div>
        <Link to="/app/meetings" className="dashboard-welcome-action">
          <CalendarClock className="h-4 w-4" />
          View meetings
          <ArrowRight className="h-4 w-4" />
        </Link>
        <div className="dashboard-welcome-orbit" aria-hidden="true" />
      </section>

      <div className="dashboard-stats">
        {statCards.map((s, index) => (
          <Card
            key={s.label}
            className={`dashboard-stat dashboard-stat-${s.tone}`}
            data-testid={`stat-${s.label.replace(/\s+/g, "-").toLowerCase()}`}
            style={{ "--stat-delay": `${80 + index * 70}ms` }}
          >
            <div className="dashboard-stat-icon"><s.icon className="h-5 w-5" /></div>
            <div>
              <p className="dashboard-stat-value">{s.value}</p>
              <p className="dashboard-stat-label">{s.label}</p>
            </div>
            <div className="dashboard-stat-spark" aria-hidden="true" />
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="dashboard-panel p-6" data-testid="upcoming-meetings-card">
            <div className="dashboard-panel-heading">
              <h2 className="font-semibold text-lg">Upcoming meetings</h2>
              <Link to="/app/meetings" className="text-sm text-primary font-medium flex items-center gap-1 hover:gap-2 transition-all">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {upcoming_meetings.length === 0 ? (
              <EmptyRow text="No upcoming meetings. Add one from the Meetings page." />
            ) : (
              <div className="divide-y divide-border">
                {upcoming_meetings.map((m) => (
                  <Link key={m.id} to={`/app/meetings/${m.id}`} data-testid={`dashboard-meeting-${m.id}`}
                    className="dashboard-list-row flex items-center justify-between gap-4 py-3.5 group">
                    <div className="min-w-0">
                      <p className="font-medium truncate group-hover:text-primary transition">{m.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono-label">
                        {meetingTypeLabel(m.meeting_type)} · {formatDateTime(m.start_time)}
                      </p>
                    </div>
                    <StatusBadge status={m.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="dashboard-panel p-6" data-testid="recent-briefs-card">
            <div className="dashboard-panel-heading"><h2>Recent briefs</h2></div>
            {recent_briefs.length === 0 ? (
              <EmptyRow text="No briefs generated yet. Open a meeting to create your first one." />
            ) : (
              <div className="divide-y divide-border">
                {recent_briefs.map((b) => (
                  <Link key={b.id} to={`/app/meetings/${b.meeting_id}`} className="dashboard-list-row flex items-center justify-between py-3 group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
                        <FileText className="h-4 w-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate group-hover:text-primary transition">{b.meeting_title}</p>
                        <p className="text-xs text-muted-foreground font-mono-label">{formatDateTime(b.generated_at)}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition" />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="dashboard-panel dashboard-usage p-6" data-testid="usage-card">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-semibold">Monthly usage</h2>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground mb-4">{plan.name} plan</p>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold tracking-tight">{usage.briefs_generated}</span>
              <span className="text-muted-foreground">/ {plan.brief_allowance} briefs</span>
            </div>
            <div className="dashboard-usage-bar mt-3">
              <div className={`dashboard-usage-bar-fill ${pct >= 100 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{Math.max(0, plan.brief_allowance - usage.briefs_generated)} remaining this month</p>
            <Link to="/app/billing" data-testid="dashboard-manage-plan" className="dashboard-manage-plan mt-4 w-full h-10 rounded-lg border border-border text-sm font-medium flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> Manage plan
            </Link>
          </Card>

          <Card className="dashboard-panel p-6" data-testid="commitments-card">
            <div className="dashboard-panel-heading"><h2>Outstanding commitments</h2></div>
            {commitments.length === 0 ? (
              <EmptyRow text="Nothing overdue. Nice." />
            ) : (
              <div className="space-y-3">
                {commitments.slice(0, 5).map((c) => (
                  <div key={c.id} className="dashboard-commitment flex items-start gap-2.5">
                    {c.status === "overdue"
                      ? <AlertTriangle className="h-4 w-4 text-[#D97706] mt-0.5 shrink-0" />
                      : <ListChecks className="h-4 w-4 text-primary mt-0.5 shrink-0" />}
                    <div className="min-w-0">
                      <p className="text-sm leading-snug">{c.description}</p>
                      <p className="text-xs text-muted-foreground font-mono-label mt-0.5">{c.source_label}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function EmptyRow({ text }) {
  return <p className="text-sm text-muted-foreground py-6 text-center">{text}</p>;
}
