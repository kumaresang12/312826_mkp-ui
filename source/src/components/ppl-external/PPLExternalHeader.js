import React from "react";
import { Zap, Phone, Menu, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useBranding } from "@/branding/BrandingProvider";

const PPLExternalHeader = () => {
  const { t: tr } = useTranslation();
  const { branding } = useBranding();
  const externalBranding = branding.externalMarketplace;

  return (
    <header className="sticky top-0 z-50 bg-[hsl(var(--brand-external-surface)/0.9)] backdrop-blur-xl border-b border-[hsl(var(--brand-external-border))]">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between h-16 px-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[hsl(var(--brand-external-primary))] flex items-center justify-center">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold text-[hsl(var(--brand-external-heading))] leading-tight">
              {externalBranding.brandTitle || tr("ppl.brand.title", { defaultValue: "PPL Electric" })}
            </span>
            <span className="text-[10px] text-[hsl(var(--brand-external-text-muted))] leading-tight">
              {externalBranding.brandSubtitle || tr("ppl.external.utilities", { defaultValue: "Utilities" })}
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-8">
          <Link to="/ppl-services" className="text-sm font-medium text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-primary))] transition-colors">
            {tr("ppl.external.nav.services", { defaultValue: "Services" })}
          </Link>
          <a href="#savings" className="text-sm font-medium text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-primary))] transition-colors">
            {tr("ppl.external.nav.saveEnergy", { defaultValue: "Save Energy" })}
          </a>
          <a href="#outages" className="text-sm font-medium text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-primary))] transition-colors">
            {tr("ppl.external.nav.outages", { defaultValue: "Outages" })}
          </a>
          <a href="#contact" className="text-sm font-medium text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-primary))] transition-colors">
            {tr("ppl.external.nav.contactUs", { defaultValue: "Contact Us" })}
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <a href={`tel:${externalBranding.supportPhone || "1-800-342-5775"}`} className="hidden md:flex items-center gap-1.5 text-sm font-medium text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-primary))] transition-colors">
            <Phone className="h-3.5 w-3.5" />
            {externalBranding.supportPhone || "1-800-342-5775"}
          </a>
          <Link to="/ppl"
            className="hidden md:inline-flex text-sm font-medium text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-primary))] transition-colors">
            {tr("ppl.external.nav.myAccount", { defaultValue: "My Account" })}
          </Link>
          <button className="h-9 px-5 rounded-xl bg-[hsl(var(--brand-external-primary))] text-sm font-medium text-white hover:bg-[hsl(var(--brand-external-primary-hover))] transition-colors flex items-center gap-2 shadow-[0_1px_4px_hsl(var(--brand-external-primary)/0.3)]">
            <MessageSquare className="h-4 w-4" />
            {tr("ppl.external.nav.chatWithUs", { defaultValue: "Chat with Us" })}
          </button>
          <button
            aria-label={tr("common.menu", { defaultValue: "Menu" })}
            className="md:hidden h-9 w-9 rounded-xl flex items-center justify-center text-[hsl(var(--brand-external-text))] hover:text-[hsl(var(--brand-external-heading))] hover:bg-[hsl(var(--brand-external-surface-muted))] transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default PPLExternalHeader;
