import React, { useState, lazy, Suspense } from "react";
import { LegalLayout } from "../components/legal/LegalLayout";
import { PlanId } from "../../config/plans";
import { BUSINESS_CONFIG } from "../../config/business";
import { Shield, Zap, Lock, CheckCircle2 } from "lucide-react";
import { Link } from "react-router";
import { PricingWidget } from "../components/PricingWidget";
import { useAuth } from "../../context/AuthContext";

const AuthModal = lazy(() => import("../components/AuthModal").then((m) => ({ default: m.AuthModal })));

export function PricingPage() {
  const { isAuthenticated, selectPlan } = useAuth();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingPlanId, setPendingPlanId] = useState<PlanId | null>(null);

  const handleSelectPlan = async (planId: PlanId) => {
    if (!isAuthenticated) {
      setPendingPlanId(planId);
      setAuthModalOpen(true);
      return;
    }

    setLoadingPlanId(planId);
    setNotice(null);
    try {
      const res = await selectPlan(planId);
      if (!res.success) {
        setNotice(res.error || "Failed to start checkout session.");
      }
    } catch (err: any) {
      setNotice(`Failed to start checkout: ${err?.message || "Unknown error"}`);
    } finally {
      setLoadingPlanId(null);
    }
  };

  const handleAuthSuccess = () => {
    if (pendingPlanId) {
      const nextPlan = pendingPlanId;
      setPendingPlanId(null);
      handleSelectPlan(nextPlan);
    }
  };

  return (
    <LegalLayout
      title="Pricing & Subscription Plans"
      subtitle="Transparent, upfront pricing in Indian Rupees (INR) for the CrackFlow desktop AI interview assistant. No hidden fees or automatic surprises."
      badge="Transparent Pricing"
      lastUpdated="December 2026"
    >
      <div className="space-y-10 text-sm md:text-base text-[#171A1F]">
        {/* Intro */}
        <section className="space-y-3">
          <p className="text-[#59616D] leading-relaxed">
            CrackFlow provides flexible Interview Hour Packs and Unlimited Subscriptions for its Windows desktop AI copilot, speech-to-text processing, and real-time guidance engines. All plans activate digitally upon payment confirmation.
          </p>
        </section>

        {/* Interactive Dashboard-Consistent Pricing Selector */}
        <section className="space-y-6">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#171A1F] border-b pb-2 border-[#E5E7EB]">
            Available Interview Hour Packs &amp; Unlimited Subscriptions
          </h2>

          {notice && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-700 text-xs flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              <span className="font-bold">{notice}</span>
            </div>
          )}

          <PricingWidget
            onSelectPlan={handleSelectPlan}
            loadingPlanId={loadingPlanId}
          />
        </section>

        {authModalOpen && (
          <Suspense fallback={null}>
            <AuthModal
              isOpen={authModalOpen}
              onClose={() => {
                setAuthModalOpen(false);
                setPendingPlanId(null);
              }}
              initialTab="signup"
              pendingPlanId={pendingPlanId}
              onSuccess={handleAuthSuccess}
            />
          </Suspense>
        )}

        {/* Unlimited Plans & Fair-Use Clarification */}
        <section className="bg-[#FAFAF8] border border-[#E5E7EB] rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-2 text-base md:text-lg font-bold text-[#171A1F]">
            <Zap size={20} className="text-[#8A6500]" />
            <span>Interview Hour Packs vs. Unlimited Subscriptions</span>
          </div>
          <div className="space-y-3 text-xs md:text-sm text-[#59616D] leading-relaxed">
            <p>
              CrackFlow offers a <strong>Free Trial</strong> (10 minutes live + 5 AI screen solves, re-claimable every 7 days), <strong>cumulative one-time Interview Hour Packs</strong> (6 Hours and 24 Hours), and <strong>recurring Unlimited Subscriptions</strong> (Monthly and Yearly Pass).
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Interview Hour Packs (One-Time):</strong> Usage is deducted only during active interview sessions and remains valid for 30, 90, or 180 calendar days depending on the selected pack.
              </li>
              <li>
                <strong>Monthly &amp; Yearly Pass Subscriptions:</strong> Provide ongoing interview access for 30 days (₹999/month) or 365 days (₹4,999/year), including continuous updates for the CrackFlow Windows desktop client.
              </li>
              <li>
                <strong>Fair Use &amp; Cloud Limits:</strong> To prevent automated infrastructure abuse, Unlimited plans are governed by generous fair-use thresholds designed for genuine personal interview schedules.
              </li>
              <li>
                <strong>Cancel Anytime:</strong> Recurring Monthly and Yearly Pass subscriptions can be canceled anytime via your web dashboard with zero cancellation fees.
              </li>
            </ul>
          </div>
        </section>

        {/* Plan Comparison & Policies Table */}
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#171A1F] border-b pb-2 border-[#E5E7EB]">
            Billing &amp; Policy Breakdown by Plan
          </h2>
          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="w-full text-left text-xs md:text-sm border-collapse">
              <thead className="bg-[#F4F4F0] text-[#171A1F]">
                <tr>
                  <th className="p-3.5 border-b border-[#E5E7EB] font-bold">Plan Detail</th>
                  <th className="p-3.5 border-b border-[#E5E7EB] font-bold">Free Trial</th>
                  <th className="p-3.5 border-b border-[#E5E7EB] font-bold">6 Hours</th>
                  <th className="p-3.5 border-b border-[#E5E7EB] font-bold">24 Hours</th>
                  <th className="p-3.5 border-b border-[#E5E7EB] font-bold">Monthly</th>
                  <th className="p-3.5 border-b border-[#E5E7EB] font-bold">Yearly Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-[#59616D]">
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Price (INR)</td>
                  <td className="p-3.5">₹0 (Free, 7-day return)</td>
                  <td className="p-3.5">₹499 one-time</td>
                  <td className="p-3.5">₹999 one-time</td>
                  <td className="p-3.5">₹999 / month</td>
                  <td className="p-3.5">₹4,999 / year</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Billing Type</td>
                  <td className="p-3.5">Free trial (no card)</td>
                  <td className="p-3.5">Free trial (no card)</td>
                  <td className="p-3.5">Free trial (no card)</td>
                  <td className="p-3.5">Recurring monthly</td>
                  <td className="p-3.5">Recurring annual</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Validity / Cycle</td>
                  <td className="p-3.5">7 days (re-claimable)</td>
                  <td className="p-3.5">90 days</td>
                  <td className="p-3.5">180 days</td>
                  <td className="p-3.5">Every 30 days</td>
                  <td className="p-3.5">Every 365 days</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Cancellation</td>
                  <td className="p-3.5">N/A (No renewals)</td>
                  <td className="p-3.5">N/A (No renewals)</td>
                  <td className="p-3.5">N/A (No renewals)</td>
                  <td className="p-3.5">Cancel anytime</td>
                  <td className="p-3.5">Cancel anytime</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Refund Policy</td>
                  <td className="p-3.5" colSpan={5}>
                    Subject to our{" "}
                    <Link to="/refund-policy" className="text-blue-700 hover:underline font-semibold">
                      Refund &amp; Cancellation Policy
                    </Link>{" "}
                    (available for unused entitlements within the refund window).
                  </td>
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Digital Delivery</td>
                  <td className="p-3.5" colSpan={5}>
                    Instant electronic entitlement activation upon successful payment. See our{" "}
                    <Link to="/shipping-policy" className="text-blue-700 hover:underline font-semibold">
                      Digital Delivery Policy
                    </Link>
                    .
                  </td>
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#171A1F]">Payment Processing</td>
                  <td className="p-3.5" colSpan={5}>
                    Processed securely via {BUSINESS_CONFIG.paymentProviderName}. Instant electronic receipts and order confirmations issued upon successful checkout.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Pre-Payment Notice & Legal Acceptance */}
        <section className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs md:text-sm space-y-3">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <Shield size={18} />
            <span>Pre-Purchase Legal Agreement Notice</span>
          </div>
          <p className="leading-relaxed">
            By initiating checkout and completing your purchase on CrackFlow, you agree to our{" "}
            <Link to="/terms-and-conditions" className="font-bold underline text-amber-950 hover:text-black">
              Terms & Conditions
            </Link>
            , acknowledge our{" "}
            <Link to="/privacy-policy" className="font-bold underline text-amber-950 hover:text-black">
              Privacy Policy
            </Link>
            , and accept our{" "}
            <Link to="/refund-policy" className="font-bold underline text-amber-950 hover:text-black">
              Refund & Cancellation Policy
            </Link>{" "}
            and{" "}
            <Link to="/shipping-policy" className="font-bold underline text-amber-950 hover:text-black">
              Digital Delivery Policy
            </Link>
            .
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-amber-800">
            <span className="flex items-center gap-1">
              <Lock size={12} /> 256-bit Encrypted Checkout
            </span>
            <span>•</span>
            <span>Processed via Verified Gateway ({BUSINESS_CONFIG.paymentProviderName})</span>
            <span>•</span>
            <span>Instant Digital Activation</span>
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}
