import { Check, Loader2 } from "lucide-react";

export function PlanCard({ plan, current, busy, onSelect, ctaLabel }) {
  const featured = plan.id === "entry";
  const professional = plan.id === "pro";
  const inr = plan.price_inr ? `Charged as ₹${plan.price_inr.toLocaleString("en-IN")} per 30 days` : "Free forever";
  return (
    <div data-testid={`plan-card-${plan.id}`}
      className={`billing-plan-card ${featured ? "billing-plan-featured" : ""} ${professional ? "billing-plan-professional" : ""} ${current ? "billing-plan-current" : ""}`}>
      <div className="billing-plan-top">
        <div>
          {featured && <span className="billing-plan-kicker">Most popular</span>}
          {professional && <span className="billing-plan-kicker billing-plan-kicker-dark">Complete access</span>}
          <h3>{plan.name}</h3>
        </div>
        {current && <span className="billing-plan-current-badge" data-testid={`plan-current-${plan.id}`}>Current</span>}
      </div>
      <div className="billing-plan-price">
        <span data-testid={`plan-price-${plan.id}`}>${plan.price_monthly}</span>
        <small>/ month</small>
      </div>
      <p className="billing-plan-inr" data-testid={`plan-inr-${plan.id}`}>{inr}</p>
      <div className="billing-plan-divider" />
      <ul className="billing-plan-features">
        {plan.features?.map((f) => (
          <li key={f}><span><Check className="h-3.5 w-3.5" /></span>{f}</li>
        ))}
      </ul>
      {onSelect && (
        <button onClick={() => onSelect(plan)} disabled={busy || current} data-testid={`plan-select-${plan.id}`}
          className="billing-plan-button">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {current ? "Current plan" : ctaLabel(plan)}
        </button>
      )}
    </div>
  );
}
