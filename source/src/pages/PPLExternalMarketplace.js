import React from "react";
import { useState } from "react";
import PPLExternalHeader from "@/components/ppl-external/PPLExternalHeader";
import PPLExternalHero from "@/components/ppl-external/PPLExternalHero";
import PPLTrustBar from "@/components/ppl-external/PPLTrustBar";
import PPLExternalAgentCard from "@/components/ppl-external/PPLExternalAgentCard";
import { pplExternalAgents, pplExternalCategories } from "@/data/pplExternalAgents";
import { useTranslation } from "react-i18next";
import { useBranding } from "@/branding/BrandingProvider";

const PPLExternalMarketplace = () => {
  const [category, setCategory] = useState("All");
  const { t: tr } = useTranslation();
  const { branding } = useBranding();
  const externalBranding = branding.externalMarketplace;
  const footerLinks = externalBranding.links || {};

  const filtered = category === "All" ? pplExternalAgents : pplExternalAgents.filter((a) => a.category === category);

  return (
    <div className="min-h-screen bg-[hsl(var(--brand-external-page-bg))]">
      <PPLExternalHeader />
      <PPLExternalHero />
      <PPLTrustBar />

      {/* Services */}
      <section id="services" className="px-6 pb-20">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-[hsl(var(--brand-external-heading))]">
              {tr("ppl.external.servicesHeading", { defaultValue: "What do you need help with?" })}
            </h2>
            <span className="text-sm text-[hsl(var(--brand-external-text-muted))]">
              {filtered.length === 1
                ? tr("ppl.external.servicesAvailableSingular", { defaultValue: "{{count}} service available", count: filtered.length })
                : tr("ppl.external.servicesAvailablePlural", { defaultValue: "{{count}} services available", count: filtered.length })}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {pplExternalCategories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  category === c
                    ? "bg-[hsl(var(--brand-external-primary))] text-white shadow-[0_2px_8px_hsl(var(--brand-external-primary)/0.3)]"
                    : "bg-[hsl(var(--brand-external-surface))] text-[hsl(var(--brand-external-text))] border border-[hsl(var(--brand-external-border))] hover:text-[hsl(var(--brand-external-heading))] hover:border-[hsl(var(--brand-external-primary)/0.3)]"
                }`}
              >
                {c === "All" ? tr("ppl.external.allServices", { defaultValue: "All Services" }) : c}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-6">
            {filtered.map((agent, i) => (
              <PPLExternalAgentCard key={agent.id} agent={agent} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[hsl(var(--brand-external-border))] py-10 px-6 bg-[hsl(var(--brand-external-surface))]">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-[hsl(var(--brand-external-text-muted))]">
          <div className="flex items-center gap-2">
            <span>{externalBranding.footerRights || tr("ppl.external.footer.rights", { defaultValue: "© 2026 PPL Electric Utilities. All rights reserved." })}</span>
          </div>
          <div className="flex items-center gap-6">
            <a href={footerLinks.privacy || "#"} className="hover:text-[hsl(var(--brand-external-primary))] transition-colors">{tr("ppl.external.footer.privacy", { defaultValue: "Privacy Policy" })}</a>
            <a href={footerLinks.terms || "#"} className="hover:text-[hsl(var(--brand-external-primary))] transition-colors">{tr("ppl.external.footer.terms", { defaultValue: "Terms of Service" })}</a>
            <a href={footerLinks.accessibility || "#"} className="hover:text-[hsl(var(--brand-external-primary))] transition-colors">{tr("ppl.external.footer.accessibility", { defaultValue: "Accessibility" })}</a>
            <a href={footerLinks.spanish || "#"} className="hover:text-[hsl(var(--brand-external-primary))] transition-colors">{tr("ppl.external.footer.spanish", { defaultValue: "Español" })}</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PPLExternalMarketplace;
