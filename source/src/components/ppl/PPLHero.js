import React from "react";
import { motion } from "framer-motion";
import { usePPLTheme, p } from "./PPLThemeContext";
import { useSelector } from "react-redux";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const PPLHero = () => {
  const { theme } = usePPLTheme();
  const tk = p(theme);
  const { username } = useSelector((state) => state.UserReducer);

  return (
    <section className="pt-14 pb-10 px-6">
      <div className="max-w-3xl mx-auto text-center">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${tk.pillBg} border ${tk.pillBorder} text-[hsl(187_100%_35%)] text-xs font-medium mb-5`}>
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(25_95%_53%)] animate-pulse" />
          PPL Electric Utilities — Internal AI Platform
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
          className={`text-4xl md:text-5xl font-bold ${tk.textPrimary} leading-tight`}>
          Welcome back, <span className="bg-gradient-to-r from-[hsl(187_100%_30%)] to-[hsl(25_95%_53%)] bg-clip-text text-transparent">{username}</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
          className={`mt-3 text-lg ${tk.heroSubtext}`}>
          Powering Pennsylvania with intelligent automation
        </motion.p>
      </div>
    </section>
  );
};

export default PPLHero;
