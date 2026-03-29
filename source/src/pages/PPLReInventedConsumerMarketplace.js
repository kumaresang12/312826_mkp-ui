import React from "react";
import { Bot } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function PPLReInventedConsumerMarketplace() {
  const { t } = useOutletContext();
  const { t: tr } = useTranslation();

  return (
    <section className="flex min-h-[56vh] items-start justify-center px-6 pb-12 pt-24 md:px-10 md:pt-28 lg:pt-32">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-6 flex justify-center">
          <Bot className="h-16 w-16 text-[hsl(182_14%_29%)]" strokeWidth={1.75} />
        </div>
        <h2 className={`text-3xl font-semibold ${t.textPrimary} md:text-4xl`}>
          {tr("ppl.consumerMarketplace.title", { defaultValue: "Consumer Catalog" })}
        </h2>
        <p className={`mx-auto mt-5 max-w-xl text-base leading-8 ${t.textSecondary} md:text-lg`}>
          {tr("ppl.consumerMarketplace.emptyState", {
            defaultValue: "No agent catalogs available for consumer access yet. Check back soon.",
          })}
        </p>
      </div>
    </section>
  );
}