import React from "react";
import { Star, ShieldCheck, MessageSquare, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const categoryColors = {
  "Billing & Payments": "bg-[hsl(187_60%_92%)] text-[hsl(187_80%_25%)]",
  "Outages & Reliability": "bg-[hsl(25_70%_93%)] text-[hsl(25_80%_35%)]",
  "Energy Savings": "bg-[hsl(152_50%_92%)] text-[hsl(152_60%_28%)]",
  "Account Services": "bg-[hsl(217_60%_93%)] text-[hsl(217_70%_35%)]",
  "Moving & New Service": "bg-[hsl(280_50%_93%)] text-[hsl(280_60%_35%)]",
};

const subCategoryColors = {
  "Bill Management": "text-[hsl(187_70%_30%)]",
  "Payment Options": "text-[hsl(187_70%_30%)]",
  "Outage Reporting": "text-[hsl(25_80%_40%)]",
  "Storm & Restoration": "text-[hsl(25_80%_40%)]",
  "Rebates & Programs": "text-[hsl(152_60%_30%)]",
  "Usage & Efficiency": "text-[hsl(152_60%_30%)]",
  "Account Management": "text-[hsl(217_70%_40%)]",
  "Rate Plans": "text-[hsl(217_70%_40%)]",
  "Start & Stop Service": "text-[hsl(280_60%_40%)]",
  "Construction & Upgrades": "text-[hsl(280_60%_40%)]",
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
      className="group relative bg-white rounded-2xl border border-[hsl(200_15%_90%)] p-6 shadow-[0_1px_3px_hsl(200_15%_50%/0.06)] hover:shadow-[0_8px_30px_hsl(200_15%_50%/0.12)] transition-all duration-300 overflow-hidden flex flex-col"
    >
      <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-[hsl(187_100%_27%/0.15)] to-transparent group-hover:via-[hsl(187_100%_27%/0.4)] transition-all duration-500" />
      <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-[hsl(187_100%_27%/0.02)] group-hover:bg-[hsl(187_100%_27%/0.05)] blur-3xl transition-all duration-700 pointer-events-none" />

      {/* Category & Rating */}
      <div className="relative flex items-center justify-between mb-2">
        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide uppercase ${categoryColors[agent.category] || "bg-[hsl(200_15%_95%)] text-[hsl(200_15%_40%)]"}`}>
          {agent.category}
        </span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[hsl(25_95%_53%/0.08)]">
          <Star className="h-3 w-3 text-[hsl(25_95%_53%)] fill-[hsl(25_95%_53%)]" />
          <span className="text-xs font-semibold text-[hsl(200_30%_15%)]">{agent.rating}</span>
        </div>
      </div>
      <span className={`relative text-[11px] font-medium mb-3 ${subCategoryColors[agent.subCategory] || "text-[hsl(200_15%_50%)]"}`}>
        {agent.subCategory}
      </span>

      {/* Title & Description */}
      <div className="relative mb-4 flex-1">
        <h3 className="text-[15px] font-bold text-[hsl(200_30%_15%)] mb-2 leading-snug tracking-tight group-hover:text-[hsl(187_100%_27%)] transition-colors duration-300">{agent.name}</h3>
        <p className="text-[13px] text-[hsl(200_15%_40%)] leading-relaxed line-clamp-2">{agent.description}</p>
      </div>

      {/* Social proof */}
      <div className="relative flex items-center gap-1.5 text-xs text-[hsl(200_10%_50%)] mb-4">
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
          <span key={badge} className="flex items-center gap-1 px-2 py-1 rounded-md bg-[hsl(152_50%_40%/0.06)] text-[11px] text-[hsl(152_60%_30%)] font-medium">
            <ShieldCheck className="h-3 w-3" />
            {badge}
          </span>
        ))}
      </div>

      {/* CTA */}
      <div className="relative pt-4 border-t border-[hsl(200_15%_92%)]">
        <button className="w-full h-10 rounded-xl bg-[hsl(187_100%_27%)] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[hsl(187_100%_32%)] active:scale-[0.98] transition-all duration-200 shadow-[0_1px_3px_hsl(187_100%_27%/0.3)]">
          <MessageSquare className="h-4 w-4" />
          {ctaLabel}
        </button>
      </div>
    </motion.div>
  );
};

export default PPLExternalAgentCard;
