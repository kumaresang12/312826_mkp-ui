import React, { useEffect, useState } from 'react';
import { Toaster as Sonner, toast } from "sonner";

const PPL_THEME_KEY = "ppl-theme";

const Toaster = (props) => {
  const [pplTheme, setPplTheme] = useState(() =>
    (typeof window !== "undefined" && window.localStorage.getItem(PPL_THEME_KEY)) || "light"
  );

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === PPL_THEME_KEY) setPplTheme(e.newValue || "light");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const isLight = pplTheme !== "dark";

  const lightClassNames = {
    toast:
      "group toast px-4 py-3 group-[.toaster]:bg-white/75 group-[.toaster]:backdrop-blur-[14px] group-[.toaster]:text-slate-900 group-[.toaster]:border group-[.toaster]:border-[#53c0c8]/50 group-[.toaster]:shadow-[0_10px_35px_rgba(0,0,0,0.15)] group-[.toaster]:rounded-[14px]",
    description: "group-[.toast]:text-slate-500 group-[.toast]:text-[12px]",
    success: "group-[.toast]:border-emerald-300/40",
    error: "group-[.toast]:border-red-300/40",
    warning: "group-[.toast]:border-amber-300/40",
    actionButton: "group-[.toast]:bg-slate-900 group-[.toast]:text-white",
    cancelButton: "group-[.toast]:bg-slate-200 group-[.toast]:text-slate-700",
    closeButton: "!absolute !top-1.5 !right-1.5 !left-auto !translate-x-0 !translate-y-0 !bg-slate-200 hover:!bg-slate-300 !border-0 !text-slate-600 !rounded-full !w-5 !h-5 !flex !items-center !justify-center",
  };

  const darkClassNames = {
    toast:
      "group toast px-4 py-3 group-[.toaster]:bg-emerald-100/70 group-[.toaster]:text-emerald-900 group-[.toaster]:border group-[.toaster]:border-emerald-300/70 group-[.toaster]:shadow-sm group-[.toaster]:backdrop-blur-md group-[.toaster]:rounded-[14px]",
    description: "group-[.toast]:text-emerald-800/85 group-[.toast]:text-[12px]",
    success: "group-[.toast]:bg-emerald-100/70 group-[.toast]:text-emerald-900 group-[.toast]:border-emerald-300/70",
    error: "group-[.toast]:bg-red-100/75 group-[.toast]:text-red-900 group-[.toast]:border-red-300/70",
    actionButton: "group-[.toast]:bg-emerald-700 group-[.toast]:text-white",
    cancelButton: "group-[.toast]:bg-zinc-800/80 group-[.toast]:text-zinc-200",
    closeButton: "!absolute !top-1.5 !right-1.5 !left-auto !translate-x-0 !translate-y-0 !bg-emerald-200 hover:!bg-emerald-300 !border-0 !text-emerald-800 !rounded-full !w-5 !h-5 !flex !items-center !justify-center",
  };

  return (
    <Sonner
      position="top-center"
      theme={pplTheme === "dark" ? "dark" : "light"}
      className="toaster group"
      closeButton
      toastOptions={{
        duration: 15000,
        classNames: isLight ? lightClassNames : darkClassNames,
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
