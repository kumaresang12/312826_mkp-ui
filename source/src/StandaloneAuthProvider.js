import React, { useMemo } from "react";
import { AuthContext } from "@riai/canvas-contracts";

/**
 * Local-only AuthProvider for `npm start` / standalone preview.
 * When loaded as a Canvas remote, the shell's CanvasProvider supplies AuthContext
 * (via Module Federation shared @riai/canvas-contracts) — this wrapper is not used.
 */
export default function StandaloneAuthProvider({ children }) {
  const value = useMemo(
    () => ({
      user: {
        email: "dev@riai.local",
        name: "Local Dev",
        groups: ["contributor", "user"],
        roles: ["contributor", "user"],
        id: "local-dev",
      },
      isAuthenticated: true,
      state: "loaded",
      logout: async () => {
        console.info("[StandaloneAuth] logout (no-op in standalone)");
      },
      login: () => {
        console.info("[StandaloneAuth] login (no-op in standalone)");
      },
    }),
    [],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
