import React from "react";
import { motion } from "framer-motion";
import { ArrowDown, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import appConfig from "@/config/runtimeBranding";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const PPLExternalHero = () => {
  const { t: tr } = useTranslation();
  const { branding = {} } = appConfig;

  return (
    <section className="pt-20 pb-16 px-6 bg-gradient-to-b from-primary/5 to-transparent">
      <div className="max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6"
        >
          <Zap className="h-3.5 w-3.5" />
          {branding.heroBadge || tr("ppl.external.hero.badge", { defaultValue: "AI-Powered Customer Service" })}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground leading-tight"
        >
          {tr("ppl.external.hero.titlePrefix", { defaultValue: "How can we" })}{" "}
          <span className="text-gradient">
            {tr("ppl.external.hero.titleHighlight", { defaultValue: "help you today?" })}
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto"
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
          <a href="#services" className="h-11 px-7 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-[var(--brand-primary-strong)] transition-colors shadow-enterprise-sm flex items-center gap-2">
            {tr("ppl.external.hero.browseServices", { defaultValue: "Browse Services" })}
            <ArrowDown className="h-4 w-4" />
          </a>
          <a href="#outages" className="h-11 px-7 rounded-xl border border-border bg-card text-sm font-semibold text-foreground hover:bg-secondary transition-colors shadow-enterprise-sm flex items-center gap-2">
            {tr("ppl.external.hero.reportOutage", { defaultValue: "Report Outage" })}
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default PPLExternalHero;
