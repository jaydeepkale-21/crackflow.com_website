import React, { useState } from "react";
import { Check, Clock, Calendar, Star, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { PlanId } from "../../config/plans";
import { trackEvent } from "../../services/analytics";

type PricingCategory = "hours" | "subscription";
type ViewMode = "total" | "per_unit";

interface PlanItem {
  id: PlanId;
  name: string;
  badge?: string;
  meta: string;
  totalPrice: string;
  totalSuffix: string;
  perUnitPrice: string;
  perUnitSuffix: string;
}

const HOURS_PLANS: PlanItem[] = [
  {
    id: "FREE_TRIAL",
    name: "Free Trial",
    badge: "Free",
    meta: "10 Mins Live · 5 AI Screen Solves · Renews every 7 days",
    totalPrice: "₹0",
    totalSuffix: "/ 7 days",
    perUnitPrice: "₹0",
    perUnitSuffix: "/ free",
  },
  {
    id: "INTERVIEW_6H",
    name: "6 Hours",
    badge: "Most Popular",
    meta: "587 AI Screen Solves · Valid 90 days",
    totalPrice: "₹499",
    totalSuffix: "/ total",
    perUnitPrice: "₹83",
    perUnitSuffix: "/ hr",
  },
  {
    id: "INTERVIEW_24H",
    name: "24 Hours / Whole Day",
    meta: "1,175 AI Screen Solves · Valid 180 days",
    totalPrice: "₹999",
    totalSuffix: "/ total",
    perUnitPrice: "₹42",
    perUnitSuffix: "/ hr",
  },
];

const SUBSCRIPTION_PLANS: PlanItem[] = [
  {
    id: "MONTHLY",
    name: "Monthly",
    meta: "1 Month · Flexible monthly access",
    totalPrice: "₹999",
    totalSuffix: "/ month",
    perUnitPrice: "₹999",
    perUnitSuffix: "/ month",
  },
  {
    id: "YEARLY",
    name: "Yearly Pass",
    badge: "Best Value",
    meta: "12 Months · Long-term access",
    totalPrice: "₹4,999",
    totalSuffix: "/ year",
    perUnitPrice: "₹417",
    perUnitSuffix: "/ mo",
  },
];

const SHARED_FEATURES = [
  "Windows Desktop App Access",
  "AI Answer Suggestions",
  "Real-time Speech-to-Text",
  "Private Desktop Overlay",
];

interface PricingWidgetProps {
  onSelectPlan: (planId: PlanId) => Promise<void> | void;
  loadingPlanId?: string | null;
  darkMode?: boolean;
  showHeader?: boolean;
}

export const PricingWidget: React.FC<PricingWidgetProps> = ({
  onSelectPlan,
  loadingPlanId = null,
  darkMode = false,
  showHeader = true,
}) => {
  const { isAuthenticated, backendUser, userProfile } = useAuth();
  const [activeCategory, setActiveCategory] = useState<PricingCategory>("hours");
  const [selectedHoursPlan, setSelectedHoursPlan] = useState<PlanId>("INTERVIEW_6H");
  const [selectedSubPlan, setSelectedSubPlan] = useState<PlanId>("MONTHLY");
  const [hoursViewMode, setHoursViewMode] = useState<ViewMode>("total");
  const [subViewMode, setSubViewMode] = useState<ViewMode>("total");

  const currentPlanTier = backendUser?.planTier || userProfile?.planTier || "none";
  const isHours = activeCategory === "hours";
  const currentPlans = isHours ? HOURS_PLANS : SUBSCRIPTION_PLANS;
  const currentSelectedId = isHours ? selectedHoursPlan : selectedSubPlan;
  const currentViewMode = isHours ? hoursViewMode : subViewMode;

  const selectedPlan =
    currentPlans.find((p) => p.id === currentSelectedId) || currentPlans[0];

  const isCurrentPlanSelected =
    isAuthenticated &&
    (currentPlanTier === selectedPlan.id ||
      (selectedPlan.id === "FREE_TRIAL" && currentPlanTier === "free_trial"));
  const isTrialCooldown =
    isAuthenticated &&
    selectedPlan.id === "FREE_TRIAL" &&
    backendUser?.trialEligible === false &&
    Boolean(backendUser?.trialNextEligibleAt);
  const isLoading = loadingPlanId === selectedPlan.id;

  const handleSelectRow = (planId: PlanId) => {
    trackEvent("pricing_select", { plan_id: planId, category: activeCategory });
    if (isHours) {
      setSelectedHoursPlan(planId);
    } else {
      setSelectedSubPlan(planId);
    }
  };

  const getButtonLabel = () => {
    if (isLoading) {
      return (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />{" "}
          {selectedPlan.id === "FREE_TRIAL" ? "Activating Trial..." : "Opening Checkout..."}
        </>
      );
    }
    if (isCurrentPlanSelected) {
      return "Current Plan";
    }
    if (isTrialCooldown && backendUser?.trialNextEligibleAt) {
      const dateStr = new Date(backendUser.trialNextEligibleAt).toLocaleDateString();
      return `Free Trial Available on ${dateStr}`;
    }
    if (selectedPlan.id === "FREE_TRIAL") {
      return "Start Free Trial · ₹0";
    }
    if (isHours) {
      return `Upgrade to ${selectedPlan.name} · ${selectedPlan.totalPrice}`;
    }
    const cleanSuffix = selectedPlan.totalSuffix.replace(/\s+/g, "");
    return `Choose ${selectedPlan.name} · ${selectedPlan.totalPrice}${cleanSuffix}`;
  };

  const surface = darkMode ? "#1B1F26" : "#FFFFFF";
  const surfaceAlt = darkMode ? "#232830" : "#F5F5F3";
  const toggleBg = darkMode ? "#232830" : "#F1F1EE";
  const border = darkMode ? "#2E333C" : "#E5E7EB";
  const textPrimary = darkMode ? "#F4F4F5" : "#0F1115";
  const textSecondary = darkMode ? "#A1AAB8" : "#59616D";
  const selectedBg = darkMode ? "#232830" : "#FAFAF8";
  const selectedBorder = darkMode ? "#F5C518" : "#0F1115";

  return (
    <div className="flex flex-col items-center w-full" style={{ fontFamily: "Manrope, sans-serif" }}>
      {showHeader && (
        <div className="text-center mb-6">
          <div
            className="inline-flex items-center p-1 rounded-full"
            role="tablist"
            aria-label="Pricing Categories"
            style={{ background: toggleBg, border: `1px solid ${border}` }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={isHours}
              onClick={() => {
                setActiveCategory("hours");
                trackEvent("pricing_category_switch", { category: "hours" });
              }}
              className="px-5 py-2 rounded-full text-[13px] font-semibold transition-all border-0 cursor-pointer"
              style={{
                background: isHours ? surface : "transparent",
                color: isHours ? textPrimary : textSecondary,
                boxShadow: isHours ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
              }}
            >
              Interview Hours
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isHours}
              onClick={() => {
                setActiveCategory("subscription");
                trackEvent("pricing_category_switch", { category: "subscription" });
              }}
              className="px-5 py-2 rounded-full text-[13px] font-semibold transition-all border-0 cursor-pointer"
              style={{
                background: !isHours ? surface : "transparent",
                color: !isHours ? textPrimary : textSecondary,
                boxShadow: !isHours ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
              }}
            >
              Subscription
            </button>
          </div>
        </div>
      )}

      {/* Main Centered Pricing Panel (Matches Dashboard PlansPage) */}
      <div
        className="w-full max-w-[600px] rounded-3xl p-5 sm:p-7"
        style={{
          background: surface,
          border: `1px solid ${border}`,
          boxShadow: "0 1px 2px rgb(15 17 21 / 0.03), 0 7px 20px rgb(15 17 21 / 0.045)",
        }}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full grid place-items-center shrink-0"
              style={{ background: darkMode ? "rgba(245,197,24,0.15)" : "#FFF8D8", color: darkMode ? "#F5C518" : "#876B00" }}
            >
              {isHours ? <Clock size={18} /> : <Calendar size={18} />}
            </div>
            <div>
              <h3 className="text-base font-bold m-0" style={{ color: textPrimary }}>
                {isHours ? "Interview Hours" : "Subscription"}
              </h3>
              <p className="text-xs m-0 mt-0.5" style={{ color: textSecondary }}>
                {isHours
                  ? "Choose the interview time that fits your preparation."
                  : "Ongoing access for continuous interview preparation."}
              </p>
            </div>
          </div>

          {/* View Switch */}
          <div
            className="inline-flex items-center p-0.5 rounded-full"
            role="group"
            aria-label="Pricing view switch"
            style={{ background: surfaceAlt, border: `1px solid ${border}` }}
          >
            <button
              type="button"
              onClick={() => {
                if (isHours) setHoursViewMode("total");
                else setSubViewMode("total");
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold border-0 cursor-pointer transition-all"
              style={{
                background: currentViewMode === "total" ? surface : "transparent",
                color: currentViewMode === "total" ? textPrimary : textSecondary,
                boxShadow: currentViewMode === "total" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              }}
            >
              Total
            </button>
            <button
              type="button"
              onClick={() => {
                if (isHours) setHoursViewMode("per_unit");
                else setSubViewMode("per_unit");
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold border-0 cursor-pointer transition-all"
              style={{
                background: currentViewMode === "per_unit" ? surface : "transparent",
                color: currentViewMode === "per_unit" ? textPrimary : textSecondary,
                boxShadow: currentViewMode === "per_unit" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              }}
            >
              {isHours ? "Per hour" : "Per month"}
            </button>
          </div>
        </div>

        {/* Selectable Horizontal Rows */}
        <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Available plans">
          {currentPlans.map((plan) => {
            const isSelected = plan.id === currentSelectedId;
            const displayPrice =
              currentViewMode === "total" ? plan.totalPrice : plan.perUnitPrice;
            const displayPeriod =
              currentViewMode === "total" ? plan.totalSuffix : plan.perUnitSuffix;

            return (
              <div
                key={plan.id}
                role="radio"
                tabIndex={0}
                aria-checked={isSelected}
                onClick={() => handleSelectRow(plan.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSelectRow(plan.id);
                  }
                }}
                className="flex items-center justify-between px-4 py-3.5 rounded-2xl cursor-pointer transition-all"
                style={{
                  background: isSelected ? selectedBg : surface,
                  border: isSelected ? `2px solid ${selectedBorder}` : `1px solid ${border}`,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-[18px] h-[18px] rounded-full grid place-items-center shrink-0"
                    style={{
                      border: `1.5px solid ${isSelected ? selectedBorder : "#C2C7CF"}`,
                    }}
                  >
                    {isSelected && (
                      <span
                        className="w-[9px] h-[9px] rounded-full"
                        style={{ background: selectedBorder }}
                      />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14.5px] font-bold" style={{ color: textPrimary }}>
                        {plan.name}
                      </span>
                      {plan.badge && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ background: "#FEF3C7", color: "#92400E" }}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[11.5px] mt-0.5" style={{ color: textSecondary }}>
                      {plan.meta}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-3">
                  <div className="text-lg font-extrabold leading-tight" style={{ color: textPrimary }}>
                    {displayPrice}
                  </div>
                  <div className="text-[10.5px] mt-0.5" style={{ color: textSecondary }}>
                    {displayPeriod}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="h-px my-5" style={{ background: border }} />

        {/* Shared Features */}
        <div className="mb-5">
          <div className="flex items-center gap-1.5 text-xs font-bold mb-3" style={{ color: textPrimary }}>
            <Star size={14} fill="#F5C518" color="#F5C518" />
            <span>
              {isHours
                ? "Included with every Interview Hours plan"
                : "Included with every subscription"}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SHARED_FEATURES.map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-xs" style={{ color: textSecondary }}>
                <Check size={14} color={darkMode ? "#F5C518" : "#8A6500"} strokeWidth={2.5} className="shrink-0" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic CTA */}
        <button
          type="button"
          disabled={isLoading || isCurrentPlanSelected}
          onClick={() => onSelectPlan(selectedPlan.id)}
          className="w-full py-3.5 px-5 rounded-xl border-0 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all hover:brightness-105 disabled:opacity-55 disabled:cursor-not-allowed"
          style={{
            background: isCurrentPlanSelected ? "#E5E7EB" : "#F5C518",
            color: isCurrentPlanSelected ? "#6B7280" : "#0F1115",
          }}
        >
          {getButtonLabel()}
        </button>

        <p className="text-[11px] text-center mt-3 mb-0" style={{ color: textSecondary }}>
          {isHours
            ? "Interview time is cumulative usage; validity is counted from purchase."
            : "Subscription access follows the active billing period."}
        </p>
      </div>
    </div>
  );
};
