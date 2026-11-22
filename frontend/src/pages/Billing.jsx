import { useEffect, useState, useCallback } from "react";
import { api, formatApiErrorDetail } from "../lib/api";
import { startCheckout } from "../lib/checkout";
import { Card, StatusBadge, formatDateTime } from "../components/ui-helpers";
import { PlanCard } from "../components/PlanCard";
import { toast } from "sonner";
import { Loader2, Receipt, ShieldCheck, CreditCard, Sparkles, CalendarClock } from "lucide-react";
import "../../styles/billing.css";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription,
  AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "../components/ui/alert-dialog";

function CurrentPlan({ sub, usage }) {
  const used = usage?.usage?.briefs_generated ?? 0;
  const allowance = sub.plan.brief_allowance;
  const paid = sub.plan.price_monthly > 0;
  const pct = allowance ? Math.min(100, Math.round((used / allowance) * 100)) : 0;
  return (
    <Card className="billing-current-card" data-testid="billing-current-plan">
      <div className="billing-current-heading">
        <div className="billing-current-icon"><CreditCard className="h-5 w-5" /></div>
        <div>
          <p>Current plan</p>
          <h2 data-testid="billing-current-plan-name">{sub.plan.name}</h2>
        </div>
      </div>
      <div className="billing-current-usage">
        <div className="billing-current-usage-copy">
          <span data-testid="billing-usage">{used} of {allowance} briefs used</span>
          <strong>{pct}%</strong>
        </div>
        <div className="billing-current-bar"><div style={{ width: `${pct}%` }} /></div>
      </div>
      {paid ? (
        <div className="billing-current-period" data-testid="billing-period-end">
          <CalendarClock className="h-4 w-4" />
          <span>Active until <strong>{formatDateTime(sub.subscription.current_period_end)}</strong></span>
        </div>
      ) : <div className="billing-current-period"><ShieldCheck className="h-4 w-4" /><span>No charge · renew whenever you choose</span></div>}
    </Card>
  );
}

function PaymentHistory({ rows }) {
  return (
    <Card className="billing-payment-card">
      <div className="billing-payment-heading">
        <div><Receipt className="h-4 w-4" /><h2>Payment history</h2></div>
        {rows.length > 0 && <span>{rows.length} {rows.length === 1 ? "payment" : "payments"}</span>}
      </div>
      {rows.length === 0 ? <div className="billing-no-payments" data-testid="billing-no-payments"><Receipt className="h-5 w-5" /><p>No payments yet.</p></div> : (
        <ul data-testid="billing-payments-list">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="billing-payment-plan">
                <span className="billing-payment-icon"><CreditCard className="h-4 w-4" /></span>
                <div><strong>{r.plan_name}</strong><small>{formatDateTime(r.paid_at || r.created_at)}</small></div>
              </div>
              <div className="billing-payment-status">
                <strong>₹{r.amount_inr.toLocaleString("en-IN")}</strong>
                <StatusBadge status={r.status === "paid" ? "done" : "failed"} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Billing() {
  const [plans, setPlans] = useState([]);
  const [sub, setSub] = useState(null);
  const [usage, setUsage] = useState(null);
  const [payments, setPayments] = useState([]);
  const [busy, setBusy] = useState("");
  const [confirmFree, setConfirmFree] = useState(null);

  const load = useCallback(() => Promise.all([
    api.get("/plans").then(({ data }) => setPlans(data)),
    api.get("/subscription").then(({ data }) => setSub(data)),
    api.get("/usage").then(({ data }) => setUsage(data)),
    api.get("/billing/payments").then(({ data }) => setPayments(data)),
  ]).catch(() => toast.error("Couldn't load billing details")), []);
  useEffect(() => { load(); }, [load]);

  const select = async (plan, confirmed = false) => {
    if (plan.price_monthly === 0 && sub.plan.price_monthly > 0 && !confirmed) { setConfirmFree(plan); return; }
    setConfirmFree(null);
    setBusy(plan.id);
    try {
      const res = await startCheckout(plan.id);
      if (res.status === "paid") toast.success(`You're on ${plan.name}. Enjoy!`);
      else if (res.status === "free") toast.success(`Switched to ${plan.name}`);
      await load();
    } catch (e) { toast.error(e.message || formatApiErrorDetail(e.response?.data?.detail)); }
    finally { setBusy(""); }
  };

  if (!sub) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const currentOrder = plans.find((p) => p.id === sub.plan.id)?.order ?? 0;
  const ctaLabel = (p) => p.price_monthly === 0 ? "Switch to free" : p.order > currentOrder ? `Upgrade to ${p.name}` : `Switch to ${p.name}`;

  return (
    <div data-testid="billing-page" className="billing-page">
      <section className="billing-hero">
        <div className="billing-hero-copy">
          <span className="billing-eyebrow">Subscription</span>
          <h1>Billing</h1>
          <p>Choose the plan that fits how many meetings you prepare for.</p>
        </div>
        <div className="billing-hero-badge"><Sparkles className="h-4 w-4" /> 30-day access</div>
        <div className="billing-hero-orbit" aria-hidden="true" />
      </section>
      <CurrentPlan sub={sub} usage={usage} />
      <div className="billing-section-heading">
        <div>
          <span>Plans</span>
          <h2>Find your pace</h2>
        </div>
      </div>
      <div className="billing-plans">
        {plans.map((p) => (
          <PlanCard key={p.id} plan={p} current={p.id === sub.plan.id} busy={busy === p.id} onSelect={select} ctaLabel={ctaLabel} />
        ))}
      </div>
      <p className="billing-security-note">
        <ShieldCheck className="h-4 w-4" /> Prices are listed in USD. Razorpay securely processes payments in INR for 30-day access.
      </p>
      <PaymentHistory rows={payments} />
      <AlertDialog open={!!confirmFree} onOpenChange={(o) => !o && setConfirmFree(null)}>
        <AlertDialogContent data-testid="downgrade-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to the free plan?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll lose the rest of your paid {sub.plan.name} period right away, and your brief allowance drops to {confirmFree?.brief_allowance} a month. This can't be refunded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="downgrade-cancel-btn">Keep {sub.plan.name}</AlertDialogCancel>
            <AlertDialogAction data-testid="downgrade-confirm-btn" onClick={() => select(confirmFree, true)}>Switch to free</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
