import React from "react";
import { Star, ShieldCheck, MessageSquare, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const categoryColors = {
  "Billing & Payments": "bg-secondary text-primary",
  "Outages & Reliability": "bg-warning/10 text-warning",
  "Energy Savings": "bg-success/10 text-success",
  "Account Services": "bg-accent/10 text-accent",
  "Moving & New Service": "bg-primary/10 text-primary",
};

const subCategoryColors = {
  "Bill Management": "text-primary",
  "Payment Options": "text-primary",
  "Outage Reporting": "text-warning",
  "Storm & Restoration": "text-warning",
  "Rebates & Programs": "text-success",
  "Usage & Efficiency": "text-success",
  "Account Management": "text-accent",
  "Rate Plans": "text-accent",
  "Start & Stop Service": "text-primary",
  "Construction & Upgrades": "text-primary",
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
      className="group relative bg-card rounded-2xl border border-border p-6 shadow-enterprise-sm hover:shadow-enterprise-lg transition-all duration-300 overflow-hidden flex flex-col"
    >
      <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-primary/20 to-transparent group-hover:via-primary/40 transition-all duration-500" />
      <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-primary/5 group-hover:bg-primary/10 blur-3xl transition-all duration-700 pointer-events-none" />

      {/* Category & Rating */}
      <div className="relative flex items-center justify-between mb-2">
        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide uppercase ${categoryColors[agent.category] || "bg-muted text-muted-foreground"}`}>
          {agent.category}
        </span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-warning/10">
          <Star className="h-3 w-3 text-warning fill-warning" />
          <span className="text-xs font-semibold text-foreground">{agent.rating}</span>
        </div>
      </div>
      <span className={`relative text-[11px] font-medium mb-3 ${subCategoryColors[agent.subCategory] || "text-muted-foreground"}`}>
        {agent.subCategory}
      </span>

      {/* Title & Description */}
      <div className="relative mb-4 flex-1">
        <h3 className="text-[15px] font-display font-bold text-foreground mb-2 leading-snug tracking-tight group-hover:text-primary transition-colors duration-300">{agent.name}</h3>
        <p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-2">{agent.description}</p>
      </div>

      {/* Social proof */}
      <div className="relative flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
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
          <span key={badge} className="flex items-center gap-1 px-2 py-1 rounded-md bg-success/10 text-[11px] text-success font-medium">
            <ShieldCheck className="h-3 w-3" />
            {badge}
          </span>
        ))}
      </div>

      {/* CTA */}
      <div className="relative pt-4 border-t border-border">
        <button className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--brand-primary-strong)] active:scale-[0.98] transition-all duration-200 shadow-enterprise-sm">
          <MessageSquare className="h-4 w-4" />
          {ctaLabel}
        </button>
      </div>
    </motion.div>
  );
};

export default PPLExternalAgentCard;
