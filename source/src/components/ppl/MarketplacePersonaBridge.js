import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const PERSONA_STORAGE_KEY = "canvas.marketplace.persona";

const PERSONA_ROUTES = {
  employee: "/ppl-reinv",
  consumer: "/ppl-reinv-consumer",
  engineering: "/ppl-reinv-engineering",
  orgadmin: "/ppl-reinv-orgadmin",
};

/**
 * Listens for Canvas shell persona switches (MarketplacePersonaControl) and
 * navigates HashRouter to the matching Reinvention persona route so sidebar
 * tabs (Register / Review / Settings / etc.) update with the persona.
 */
export default function MarketplacePersonaBridge() {
  const navigate = useNavigate();

  useEffect(() => {
    const applyRoute = (route) => {
      if (typeof route === "string" && route.startsWith("/")) {
        navigate(route);
      }
    };

    // Canvas may emit before the remote mounts — apply stored persona on load.
    try {
      const stored = localStorage.getItem(PERSONA_STORAGE_KEY);
      if (stored && PERSONA_ROUTES[stored]) {
        applyRoute(PERSONA_ROUTES[stored]);
      }
    } catch {
      /* ignore */
    }

    const onPersonaChange = (event) => {
      applyRoute(event?.detail?.route);
    };

    window.addEventListener("marketplace-persona-change", onPersonaChange);
    return () => window.removeEventListener("marketplace-persona-change", onPersonaChange);
  }, [navigate]);

  return null;
}
