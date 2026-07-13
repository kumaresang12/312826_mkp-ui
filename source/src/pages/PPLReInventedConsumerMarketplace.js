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
        <div className="mb-8 flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-[28px] border border-[hsl(200_18%_88%)] bg-[hsl(200_20%_97%)]">
            <Bot className="h-12 w-12 text-[hsl(210_14%_78%)]" strokeWidth={1.75} />
          </div>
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