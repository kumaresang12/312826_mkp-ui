import React from "react";
import { useState } from "react";
import PPLSidebar from "@/components/ppl/PPLSidebar";
import PPLHeader from "@/components/ppl/PPLHeader";
import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import AgentChatCanvas from "@/components/ppl/AgentChatCanvas";
import { PPLThemeProvider, usePPLTheme, p } from "@/components/ppl/PPLThemeContext";
import { pplAgents, pplActiveAgents } from "@/data/pplAgents";
import { motion } from "framer-motion";
import { Heart, Clock, TrendingUp, Star } from "lucide-react";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const favoriteIds = ["ppl-1", "ppl-4", "ppl-7", "ppl-10", "ppl-13", "ppl-14", "ppl-17", "ppl-20"];
const recentIds = ["ppl-1", "ppl-7", "ppl-4", "ppl-17"];

const PPLMyAgentsInner = () => {
  const [runningAgent, setRunningAgent] = useState(null);
  const { theme } = usePPLTheme();
  const tk = p(theme);
  const { t: tr } = useTranslation();

  const favorites = pplAgents.filter(a => favoriteIds.includes(a.id));
  const recent = pplAgents.filter(a => recentIds.includes(a.id));
  const recommended = pplAgents.filter(a => ["ppl-2", "ppl-11", "ppl-16", "ppl-19"].includes(a.id));

  const resolveStatusLabel = (raw) => {
    const statusKey = String(raw || "").toLowerCase().trim().replace(/\s+/g, "_");
    return tr(`ppl.hub.status.${statusKey}`, { defaultValue: raw || "-" });
  };

  const resolveRiskLabel = (raw) => {
    const riskKey = String(raw || "").toLowerCase().trim();
    return tr(`ppl.myAgents.risk.${riskKey}`, { defaultValue: raw || "-" });
  };

  return (
    <div className={`flex min-h-screen ${tk.pageBg} w-full`}>
      <PPLSidebar />
      <div className="flex-1 overflow-auto">
        <PPLHeader />

        <div className="px-6 py-8">
          <div className="max-w-[1440px] mx-auto">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
              <h1 className={`text-2xl font-bold ${tk.textPrimary} mb-2`}>
                {tr("ppl.sidebar.myAgents", { defaultValue: "My Agents" })}
              </h1>
              <p className={`text-sm ${tk.textMuted}`}>
                {tr("ppl.myAgents.subtitle", {
                  defaultValue: "Your favorited grid operations, field service, and compliance agents.",
                })}
              </p>
            </motion.div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              {[
                { key: "favorites", label: tr("common.favorites", { defaultValue: "Favorites" }), value: String(favorites.length), icon: Heart, color: "text-[hsl(0_72%_55%)]" },
                { key: "recentlyUsed", label: tr("common.recentlyUsed", { defaultValue: "Recently Used" }), value: String(recent.length), icon: Clock, color: "text-[hsl(187_100%_27%)]" },
                { key: "totalRuns", label: tr("common.totalRuns", { defaultValue: "Total Runs" }), value: "3,247", icon: TrendingUp, color: "text-[hsl(152_60%_45%)]" },
                { key: "avgRating", label: tr("common.avgRating", { defaultValue: "Avg Rating" }), value: "4.86", icon: Star, color: "text-[hsl(25_95%_53%)]" },
              ].map((s, i) => (
                <motion.div key={s.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}
                  className={`${tk.cardBg} rounded-2xl border ${tk.border} p-5`}>
                  <s.icon className={`h-5 w-5 ${s.color} mb-2`} />
                  <p className={`text-2xl font-bold ${tk.textPrimary}`}>{s.value}</p>
                  <p className={`text-xs ${tk.textMuted} mt-1`}>{s.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Favorites */}
            <section className="mb-10">
              <div className="flex items-center gap-2 mb-5">
                <Heart className="h-5 w-5 text-[hsl(0_72%_55%)]" />
                <h2 className={`text-lg font-semibold ${tk.textPrimary}`}>
                  {tr("common.favorites", { defaultValue: "Favorites" })}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {favorites.map((agent, i) => (
                  <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={setRunningAgent} />
                ))}
              </div>
            </section>

            {/* Recently Used */}
            <section className="mb-10">
              <div className="flex items-center gap-2 mb-5">
                <Clock className="h-5 w-5 text-[hsl(187_100%_27%)]" />
                <h2 className={`text-lg font-semibold ${tk.textPrimary}`}>
                  {tr("common.recentlyUsed", { defaultValue: "Recently Used" })}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {recent.map((agent, i) => (
                  <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={setRunningAgent} />
                ))}
              </div>
            </section>

            {/* Active Runs */}
            <section className="mb-10">
              <div className="flex items-center gap-2 mb-5">
                <Clock className="h-5 w-5 text-[hsl(187_100%_27%)]" />
                <h2 className={`text-lg font-semibold ${tk.textPrimary}`}>
                  {tr("common.activeRuns", { defaultValue: "Active Runs" })}
                </h2>
              </div>
              <div className={`${tk.cardBg} rounded-2xl border ${tk.border} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className={`border-b ${tk.border}`}>
                        <th className={`text-left font-medium ${tk.textMuted} px-5 py-3.5`}>{tr("common.agent", { defaultValue: "Agent" })}</th>
                        <th className={`text-left font-medium ${tk.textMuted} px-5 py-3.5`}>{tr("common.department", { defaultValue: "Department" })}</th>
                        <th className={`text-left font-medium ${tk.textMuted} px-5 py-3.5`}>{tr("common.status", { defaultValue: "Status" })}</th>
                        <th className={`text-left font-medium ${tk.textMuted} px-5 py-3.5`}>{tr("common.lastRun", { defaultValue: "Last Run" })}</th>
                        <th className={`text-left font-medium ${tk.textMuted} px-5 py-3.5`}>{tr("common.risk", { defaultValue: "Risk" })}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pplActiveAgents.map((a, i) => (
                        <tr key={i} className={`border-b ${tk.borderSubtle} last:border-0 ${tk.tableRowHover} transition-colors`}>
                          <td className={`px-5 py-4 font-medium ${tk.textPrimary}`}>{a.agent}</td>
                          <td className={`px-5 py-4 ${tk.textSecondary}`}>{a.department}</td>
                          <td className="px-5 py-4">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              a.status === "Running" ? "bg-[hsl(187_100%_27%/0.12)] text-[hsl(187_100%_35%)]" :
                              a.status === "Completed" ? "bg-[hsl(152_50%_40%/0.12)] text-[hsl(152_60%_45%)]" :
                              "bg-[hsl(25_95%_53%/0.12)] text-[hsl(25_95%_50%)]"
                            }`}>{resolveStatusLabel(a.status)}</span>
                          </td>
                          <td className={`px-5 py-4 ${tk.textSecondary}`}>{a.lastRun}</td>
                          <td className={`px-5 py-4 font-medium ${
                            a.riskLevel === "Low" ? "text-[hsl(152_60%_45%)]" : a.riskLevel === "Medium" ? "text-[hsl(25_95%_53%)]" : "text-[hsl(0_72%_55%)]"
                          }`}>{resolveRiskLabel(a.riskLevel)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Recommended */}
            <section className="mb-10">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp className="h-5 w-5 text-[hsl(152_60%_45%)]" />
                <h2 className={`text-lg font-semibold ${tk.textPrimary}`}>{tr("common.recommendedForYou", { defaultValue: "Recommended for You" })}</h2>
                <span className={`text-xs ${tk.textMuted} ml-2`}>{tr("ppl.myAgents.recommendedSubtitle", { defaultValue: "Based on your role & usage patterns" })}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {recommended.map((agent, i) => (
                  <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={setRunningAgent} />
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>

      {runningAgent && (
        <AgentChatCanvas agent={runningAgent} light={theme === "light"} onClose={() => setRunningAgent(null)} />
      )}
    </div>
  );
};

function PPLMyAgents() {
  return (
    <PPLThemeProvider>
      <PPLMyAgentsInner />
    </PPLThemeProvider>
  );
}

export default PPLMyAgents;
