import React from "react";
import { motion } from "framer-motion";
import { ArrowDown, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const PPLExternalHero = () => {
  const { t: tr } = useTranslation();

  return (
    <section className="pt-20 pb-16 px-6 bg-[var(--brand-external-hero-bg)]">
      <div className="max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[hsl(var(--brand-external-hero-badge-bg))] border border-[hsl(var(--brand-external-hero-badge-border))] text-[hsl(var(--brand-external-hero-badge-text))] text-sm font-medium mb-6"
        >
          <Zap className="h-3.5 w-3.5" />
          {tr("ppl.external.hero.badge", { defaultValue: "AI-Powered Customer Service" })}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="text-4xl md:text-5xl lg:text-6xl font-bold text-[hsl(var(--brand-external-heading))] leading-tight"
        >
          {tr("ppl.external.hero.titlePrefix", { defaultValue: "How can we" })}{" "}
          <span className="bg-gradient-to-r from-[hsl(var(--brand-external-hero-highlight-start))] to-[hsl(var(--brand-external-hero-highlight-end))] bg-clip-text text-transparent">
            {tr("ppl.external.hero.titleHighlight", { defaultValue: "help you today?" })}
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-5 text-lg text-[hsl(var(--brand-external-text))] max-w-xl mx-auto"
        >
          {tr("ppl.external.hero.subtitle", {
            defaultValue:
              "Pay your bill, report an outage, find energy savings, or manage your account — all through our AI-powered assistants.",
          })}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mt-8 flex items-center justify-center gap-4"
        >
          <a href="#services" className="h-11 px-7 rounded-xl bg-[hsl(var(--brand-external-primary))] text-sm font-semibold text-white hover:bg-[hsl(var(--brand-external-primary-hover))] transition-colors shadow-[0_2px_8px_hsl(var(--brand-external-primary)/0.3)] flex items-center gap-2">
            {tr("ppl.external.hero.browseServices", { defaultValue: "Browse Services" })}
            <ArrowDown className="h-4 w-4" />
          </a>
          <a href="#outages" className="h-11 px-7 rounded-xl border border-[hsl(var(--brand-external-border))] bg-[hsl(var(--brand-external-surface))] text-sm font-semibold text-[hsl(var(--brand-external-heading))] hover:bg-[hsl(var(--brand-external-page-bg))] transition-colors shadow-sm flex items-center gap-2">
            {tr("ppl.external.hero.reportOutage", { defaultValue: "Report Outage" })}
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default PPLExternalHero;
