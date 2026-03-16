import React from "react";
import { motion } from "framer-motion";
import { ArrowDown, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const PPLExternalHero = () => {
  const { t: tr } = useTranslation();

  return (
    <section className="pt-20 pb-16 px-6 bg-gradient-to-b from-[hsl(187_100%_27%/0.04)] to-transparent">
      <div className="max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[hsl(187_100%_27%/0.08)] border border-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_30%)] text-sm font-medium mb-6"
        >
          <Zap className="h-3.5 w-3.5" />
          {tr("ppl.external.hero.badge", { defaultValue: "AI-Powered Customer Service" })}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="text-4xl md:text-5xl lg:text-6xl font-bold text-[hsl(200_30%_15%)] leading-tight"
        >
          {tr("ppl.external.hero.titlePrefix", { defaultValue: "How can we" })}{" "}
          <span className="bg-gradient-to-r from-[hsl(187_100%_27%)] to-[hsl(25_95%_50%)] bg-clip-text text-transparent">
            {tr("ppl.external.hero.titleHighlight", { defaultValue: "help you today?" })}
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-5 text-lg text-[hsl(200_15%_40%)] max-w-xl mx-auto"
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
          <a href="#services" className="h-11 px-7 rounded-xl bg-[hsl(187_100%_27%)] text-sm font-semibold text-white hover:bg-[hsl(187_100%_32%)] transition-colors shadow-[0_2px_8px_hsl(187_100%_27%/0.3)] flex items-center gap-2">
            {tr("ppl.external.hero.browseServices", { defaultValue: "Browse Services" })}
            <ArrowDown className="h-4 w-4" />
          </a>
          <a href="#outages" className="h-11 px-7 rounded-xl border border-[hsl(200_15%_88%)] bg-white text-sm font-semibold text-[hsl(200_30%_15%)] hover:bg-[hsl(200_15%_97%)] transition-colors shadow-sm flex items-center gap-2">
            {tr("ppl.external.hero.reportOutage", { defaultValue: "Report Outage" })}
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default PPLExternalHero;
