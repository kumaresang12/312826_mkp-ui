import React from "react";
import { ShieldCheck, Lock, Clock, Phone } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const trustItems = [
  { icon: ShieldCheck, labelKey: "ppl.external.trust.pucApproved", defaultLabel: "PUC Regulated & Approved" },
  { icon: Lock, labelKey: "ppl.external.trust.secureEncrypted", defaultLabel: "Secure & Encrypted" },
  { icon: Clock, labelKey: "ppl.external.trust.available247", defaultLabel: "Available 24/7" },
  { icon: Phone, labelKey: "ppl.external.trust.liveSupport", defaultLabel: "Live support: {{phone}}", values: { phone: "1-800-342-5775" } },
];

const PPLTrustBar = () => {
  const { t: tr } = useTranslation();

  return (
    <section className="py-10 px-6 border-t border-[hsl(var(--brand-external-border-soft))]">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-wrap items-center justify-center gap-8 md:gap-16"
        >
          {trustItems.map((item) => {
            const Icon = item.icon;
            const label = tr(item.labelKey, { defaultValue: item.defaultLabel, ...(item.values ?? {}) });
            return (
              <div key={item.labelKey} className="flex items-center gap-2.5 text-[hsl(var(--brand-external-text))]">
                <Icon className="h-5 w-5 text-[hsl(var(--brand-external-primary))]" />
                <span className="text-sm font-medium">{label}</span>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
};

export default PPLTrustBar;
