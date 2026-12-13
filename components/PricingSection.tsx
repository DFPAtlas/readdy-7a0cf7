"use client";

import Link from "next/link";
import { pricingPlans } from "@/app/pricing/PricingData";

// Single source of truth for prices and plan features: app/pricing/PricingData.ts
const plans = pricingPlans.map((plan) => ({
  name: plan.name,
  price: plan.monthlyPrice === null ? "Custom" : String(plan.monthlyPrice),
  description: plan.description,
  features: plan.features.slice(0, 7),
  cta: plan.ctaText,
  popular: plan.popular,
}));

export default function PricingSection() {
  return (
    <section className="w-full py-20 px-6 lg:px-12 bg-[color:var(--lh-ivory)]">
      <div className="w-full max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-[color:var(--lh-navy)] mb-4">Simple, Transparent Pricing</h2>
          <p className="text-[color:var(--lh-slate)] max-w-2xl mx-auto">
            No hidden fees. No setup costs. Pay monthly, or annually and save up to 17%. Cancel anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-xl border p-6 flex flex-col ${
                plan.popular ? "border-[color:var(--lh-gold)] shadow-lg" : "border-[color:var(--lh-border)]"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-[color:var(--lh-gold)] text-[color:var(--lh-navy)] text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">Most Popular</span>
                </div>
              )}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-[color:var(--lh-navy)]">{plan.name}</h3>
                <p className="text-sm text-[color:var(--lh-slate)] mt-1">{plan.description}</p>
              </div>
              <div className="mb-6">
                {plan.price === "Custom" ? (
                  <p className="text-3xl font-bold text-[color:var(--lh-navy)]">{plan.price}</p>
                ) : (
                  <div className="flex items-baseline gap-1">
                    <span className="text-[color:var(--lh-muted)] text-sm">£</span>
                    <span className="text-4xl font-bold text-[color:var(--lh-navy)]">{plan.price}</span>
                    <span className="text-[color:var(--lh-muted)] text-sm">/month</span>
                  </div>
                )}
                <p className="text-xs text-[color:var(--lh-muted)] mt-1">{plan.price === "Custom" ? "Tailored to your portfolio" : "Per month. 14-day free trial."}</p>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-[color:var(--lh-charcoal)]">
                    <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="ri-check-line text-[color:var(--lh-success)] text-sm"></i>
                    </div>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/pricing">
                <button
                  className={`w-full py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    plan.popular
                      ? "bg-[color:var(--lh-gold)] text-[color:var(--lh-navy)] hover:bg-[color:var(--lh-antique)]"
                      : "border border-[color:var(--lh-border)] text-[color:var(--lh-navy)] hover:bg-[color:var(--lh-pale)]"
                  }`}
                >
                  {plan.cta}
                </button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}