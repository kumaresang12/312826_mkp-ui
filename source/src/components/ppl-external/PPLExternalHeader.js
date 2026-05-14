import React from "react";
import { Phone, Menu, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import appConfig from "@/config/runtimeBranding";
import BrandPrimaryMark from "@/components/ppl/BrandPrimaryMark";

const PPLExternalHeader = () => {
  const { t: tr } = useTranslation();
  const { branding = {}, external = {} } = appConfig;
  const headerTitle = external.header?.title || branding.appName || tr("ppl.brand.title", { defaultValue: "PPL Electric" });
  const headerSubtitle = external.header?.subtitle || tr("ppl.external.utilities", { defaultValue: "Utilities" });
  const headerPhone = external.header?.phone || "1-800-342-5775";

  return (
    <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl border-b border-border">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between h-16 px-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
            <BrandPrimaryMark
              branding={branding}
              alt={`${headerTitle} logo`}
              imageClassName="h-5 w-auto object-contain"
              glyphClassName="text-primary-foreground text-lg font-bold"
              fallbackClassName="h-5 w-5"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold text-foreground leading-tight">
              {headerTitle}
            </span>
            <span className="text-[10px] text-muted-foreground leading-tight">
              {headerSubtitle}
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-8">
          <Link to="/ppl-services" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            {tr("ppl.external.nav.services", { defaultValue: "Services" })}
          </Link>
          <a href="#savings" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            {tr("ppl.external.nav.saveEnergy", { defaultValue: "Save Energy" })}
          </a>
          <a href="#outages" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            {tr("ppl.external.nav.outages", { defaultValue: "Outages" })}
          </a>
          <a href="#contact" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            {tr("ppl.external.nav.contactUs", { defaultValue: "Contact Us" })}
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <a href={`tel:${headerPhone}`} className="hidden md:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            <Phone className="h-3.5 w-3.5" />
            {headerPhone}
          </a>
          <Link to="/ppl"
            className="hidden md:inline-flex text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            {tr("ppl.external.nav.myAccount", { defaultValue: "My Account" })}
          </Link>
          <button className="h-9 px-5 rounded-xl bg-primary text-sm font-medium text-primary-foreground hover:bg-[var(--brand-primary-strong)] transition-colors flex items-center gap-2 shadow-enterprise-sm">
            <MessageSquare className="h-4 w-4" />
            {tr("ppl.external.nav.chatWithUs", { defaultValue: "Chat with Us" })}
          </button>
          <button
            aria-label={tr("common.menu", { defaultValue: "Menu" })}
            className="md:hidden h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default PPLExternalHeader;
