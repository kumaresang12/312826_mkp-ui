import React from "react";
import { Bot } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function PPLReInventedConsumerMarketplace() {
  const { t } = useOutletContext();
  const { t: tr } = useTranslation();

  return (
    <section className="flex min-h-[52vh] items-center justify-center px-6 py-12 md:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full border border-[hsl(220_18%_90%)] bg-[hsl(210_20%_98%)]">
          <Bot className={`h-12 w-12 ${t.textMuted}`} strokeWidth={1.75} />
        </div>
        <h2 className={`text-3xl font-semibold ${t.textPrimary}`}>
          {tr("ppl.consumerMarketplace.title", { defaultValue: "Consumer Catalog" })}
        </h2>
        <p className={`mx-auto mt-6 max-w-xl text-lg leading-8 ${t.textSecondary}`}>
          {tr("ppl.consumerMarketplace.emptyState", {
            defaultValue: "No agent catalogs available for consumer access yet. Check back soon.",
          })}
        </p>
      </div>
    </section>
  );
}