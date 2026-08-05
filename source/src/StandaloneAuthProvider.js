import React, { useMemo } from "react";
import { AuthContext } from "@riai/canvas-contracts";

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
