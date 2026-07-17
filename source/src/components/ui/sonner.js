import React from 'react';
import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

const PPL_THEME_KEY = "ppl-theme";
const Toaster = (props) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        duration: 2000,
        classNames: {
          toast:
            "group toast px-3 py-2.5 group-[.toaster]:bg-emerald-100/70 group-[.toaster]:text-emerald-900 group-[.toaster]:border-emerald-300/70 group-[.toaster]:shadow-sm backdrop-blur-md",
          description: "group-[.toast]:text-emerald-800/85",
          success: "group-[.toast]:bg-emerald-100/70 group-[.toast]:text-emerald-900 group-[.toast]:border-emerald-300/70",
          error: "group-[.toast]:bg-red-100/75 group-[.toast]:text-red-900 group-[.toast]:border-red-300/70",
          actionButton: "group-[.toast]:bg-emerald-700 group-[.toast]:text-white",
          cancelButton: "group-[.toast]:bg-zinc-800/80 group-[.toast]:text-zinc-200",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
