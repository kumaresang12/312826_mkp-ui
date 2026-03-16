import React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Zap, Eye, EyeOff, LogIn } from "lucide-react";
import { useTranslation } from "react-i18next";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const MOCK_USERS = [
  { email: "maria@pplelectric.com", password: "demo123", name: "Maria K." },
  { email: "admin@pplelectric.com", password: "demo123", name: "Admin" },
];

export default function PPLLogin() {
  const navigate = useNavigate();
  const { t: tr } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    setTimeout(() => {
      const user = MOCK_USERS.find((u) => u.email === email && u.password === password);
      if (user || (email && password)) {
        // Accept any non-empty credentials for demo
        sessionStorage.setItem("ppl-auth", "true");
        navigate("/ppl-reinv");
      } else {
        setError(tr("ppl.login.errorMissingCredentials", { defaultValue: "Please enter your credentials." }));
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[hsl(200_15%_97%)] flex items-center justify-center p-4">
      {/* Subtle background pattern */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-[hsl(187_100%_27%/0.06)] blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-[hsl(25_95%_53%/0.05)] blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Card */}
        <div className="bg-white rounded-3xl border border-[hsl(200_15%_90%)] shadow-xl shadow-[hsl(200_30%_20%/0.06)] p-8">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[hsl(187_100%_27%)] to-[hsl(187_100%_35%)] flex items-center justify-center mb-4 shadow-lg shadow-[hsl(187_100%_27%/0.3)]">
              <Zap className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-xl font-bold text-[hsl(200_30%_15%)]">
              {tr("ppl.brand.title", { defaultValue: "PPL Electric" })}
            </h1>
            <p className="text-sm text-[hsl(200_15%_40%)] mt-1">
              {tr("ppl.login.subtitle", { defaultValue: "Sign in to your AI platform" })}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[hsl(200_15%_40%)] mb-1.5">
                {tr("common.email", { defaultValue: "Email" })}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maria@pplelectric.com"
                className="w-full h-11 px-4 rounded-xl bg-[hsl(200_15%_96%)] border border-[hsl(200_15%_88%)] text-sm text-[hsl(200_30%_15%)] placeholder:text-[hsl(200_10%_60%)] focus:outline-none focus:ring-2 focus:ring-[hsl(187_100%_27%/0.3)] focus:border-[hsl(187_100%_27%/0.5)] transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[hsl(200_15%_40%)] mb-1.5">
                {tr("common.password", { defaultValue: "Password" })}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-4 pr-11 rounded-xl bg-[hsl(200_15%_96%)] border border-[hsl(200_15%_88%)] text-sm text-[hsl(200_30%_15%)] placeholder:text-[hsl(200_10%_60%)] focus:outline-none focus:ring-2 focus:ring-[hsl(187_100%_27%/0.3)] focus:border-[hsl(187_100%_27%/0.5)] transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(200_10%_55%)] hover:text-[hsl(200_30%_15%)] transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xs text-red-500 font-medium"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[hsl(187_100%_27%)] hover:bg-[hsl(187_100%_24%)] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-lg shadow-[hsl(187_100%_27%/0.25)]"
            >
              {loading ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  {tr("common.signIn", { defaultValue: "Sign In" })}
                </>
              )}
            </button>
          </form>

          {/* Demo hint */}
          <div className="mt-6 p-3 rounded-xl bg-[hsl(187_100%_27%/0.05)] border border-[hsl(187_100%_27%/0.1)]">
            <p className="text-[11px] text-[hsl(200_15%_40%)] text-center">
              <span className="font-semibold text-[hsl(187_100%_35%)]">
                {tr("ppl.login.demoLabel", { defaultValue: "Demo:" })}
              </span>{" "}
              {tr("ppl.login.demoHint", { defaultValue: "Use any email & password to sign in" })}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
