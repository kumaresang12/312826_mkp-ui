import React from "react";
import { Star, ShieldCheck, MessageSquare, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const categoryColors = {
  "Billing & Payments": "bg-[hsl(var(--brand-external-category-billing-bg))] text-[hsl(var(--brand-external-category-billing-text))]",
  "Outages & Reliability": "bg-[hsl(var(--brand-external-category-outage-bg))] text-[hsl(var(--brand-external-category-outage-text))]",
  "Energy Savings": "bg-[hsl(var(--brand-external-category-energy-bg))] text-[hsl(var(--brand-external-category-energy-text))]",
  "Account Services": "bg-[hsl(var(--brand-external-category-account-bg))] text-[hsl(var(--brand-external-category-account-text))]",
  "Moving & New Service": "bg-[hsl(var(--brand-external-category-moving-bg))] text-[hsl(var(--brand-external-category-moving-text))]",
};

const subCategoryColors = {
  "Bill Management": "text-[hsl(var(--brand-external-category-billing-text))]",
  "Payment Options": "text-[hsl(var(--brand-external-category-billing-text))]",
  "Outage Reporting": "text-[hsl(var(--brand-external-category-outage-text))]",
  "Storm & Restoration": "text-[hsl(var(--brand-external-category-outage-text))]",
  "Rebates & Programs": "text-[hsl(var(--brand-external-category-energy-text))]",
  "Usage & Efficiency": "text-[hsl(var(--brand-external-category-energy-text))]",
  "Account Management": "text-[hsl(var(--brand-external-category-account-text))]",
  "Rate Plans": "text-[hsl(var(--brand-external-category-account-text))]",
  "Start & Stop Service": "text-[hsl(var(--brand-external-category-moving-text))]",
  "Construction & Upgrades": "text-[hsl(var(--brand-external-category-moving-text))]",
};

const categoryCTA = {
  "Billing & Payments": "Pay Now",
  "Outages & Reliability": "Report Now",
  "Energy Savings": "Get Savings",
  "Account Services": "Open",
  "Moving & New Service": "Get Started",
};

const PPLExternalAgentCard = ({ agent, index }) => {
  const { t: tr } = useTranslation();

  const ctaKeyByCategory = {
    "Billing & Payments": "ppl.external.cta.payNow",
    "Outages & Reliability": "ppl.external.cta.reportNow",
    "Energy Savings": "ppl.external.cta.getSavings",
    "Account Services": "ppl.external.cta.open",
    "Moving & New Service": "ppl.external.cta.getStarted",
  };

  const ctaLabel = tr(ctaKeyByCategory[agent.category] ?? "ppl.external.cta.startConversation", {
    defaultValue: categoryCTA[agent.category] || "Start Conversation",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.25, 0.46, 0.45, 0.94] }}
      whileHover={{ y: -4, transition: { duration: 0.25, ease: "easeOut" } }}
      className="group relative bg-[hsl(var(--brand-external-surface))] rounded-2xl border border-[hsl(var(--brand-external-border))] p-6 shadow-[0_1px_3px_hsl(var(--brand-external-text-muted)/0.06)] hover:shadow-[0_8px_30px_hsl(var(--brand-external-text-muted)/0.12)] transition-all duration-300 overflow-hidden flex flex-col"
    >
      <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-[hsl(var(--brand-external-primary)/0.15)] to-transparent group-hover:via-[hsl(var(--brand-external-primary)/0.4)] transition-all duration-500" />
      <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-[hsl(var(--brand-external-primary)/0.02)] group-hover:bg-[hsl(var(--brand-external-primary)/0.05)] blur-3xl transition-all duration-700 pointer-events-none" />

      {/* Category & Rating */}
      <div className="relative flex items-center justify-between mb-2">
        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide uppercase ${categoryColors[agent.category] || "bg-[hsl(var(--brand-external-surface-muted))] text-[hsl(var(--brand-external-text))]"}`}>
          {agent.category}
        </span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[hsl(var(--brand-external-rating-bg))]">
          <Star className="h-3 w-3 text-[hsl(var(--brand-external-rating))] fill-[hsl(var(--brand-external-rating))]" />
          <span className="text-xs font-semibold text-[hsl(var(--brand-external-heading))]">{agent.rating}</span>
        </div>
      </div>
      <span className={`relative text-[11px] font-medium mb-3 ${subCategoryColors[agent.subCategory] || "text-[hsl(var(--brand-external-text-muted))]"}`}>
        {agent.subCategory}
      </span>

      {/* Title & Description */}
      <div className="relative mb-4 flex-1">
        <h3 className="text-[15px] font-bold text-[hsl(var(--brand-external-heading))] mb-2 leading-snug tracking-tight group-hover:text-[hsl(var(--brand-external-primary))] transition-colors duration-300">{agent.name}</h3>
        <p className="text-[13px] text-[hsl(var(--brand-external-text))] leading-relaxed line-clamp-2">{agent.description}</p>
      </div>

      {/* Social proof */}
      <div className="relative flex items-center gap-1.5 text-xs text-[hsl(var(--brand-external-text-muted))] mb-4">
        <Users className="h-3.5 w-3.5" />
        <span className="font-medium">
          {tr("ppl.external.conversationsCount", {
            defaultValue: "{{value}}+ conversations",
            value: agent.usageCount.toLocaleString(),
          })}
        </span>
      </div>

      {/* Badges */}
      <div className="relative flex flex-wrap gap-1.5 mb-5">
        {agent.badges.slice(0, 2).map((badge) => (
          <span key={badge} className="flex items-center gap-1 px-2 py-1 rounded-md bg-[hsl(var(--brand-external-success-bg))] text-[11px] text-[hsl(var(--brand-external-success))] font-medium">
            <ShieldCheck className="h-3 w-3" />
            {badge}
          </span>
        ))}
      </div>

      {/* CTA */}
      <div className="relative pt-4 border-t border-[hsl(var(--brand-external-border-soft))]">
        <button className="w-full h-10 rounded-xl bg-[hsl(var(--brand-external-primary))] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[hsl(var(--brand-external-primary-hover))] active:scale-[0.98] transition-all duration-200 shadow-[0_1px_3px_hsl(var(--brand-external-primary)/0.3)]">
          <MessageSquare className="h-4 w-4" />
          {ctaLabel}
        </button>
      </div>
    </motion.div>
  );
};

export default PPLExternalAgentCard;
