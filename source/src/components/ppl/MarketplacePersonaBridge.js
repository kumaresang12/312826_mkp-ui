import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const PERSONA_STORAGE_KEY = "canvas.marketplace.persona";

const PERSONA_ROUTES = {
  employee: "/ppl-reinv",
  consumer: "/ppl-reinv-consumer",
  engineering: "/ppl-reinv-engineering",
  orgadmin: "/ppl-reinv-orgadmin",
};

function routeMatches(pathname, route) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/**
 * Applies stored persona route once on mount (MemoryRouter initialEntries usually
 * already matches). Persona switching is owned by MarketplacePersonaSwitcher in mkp-ui.
 */
export default function MarketplacePersonaBridge() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PERSONA_STORAGE_KEY);
      const route = stored && PERSONA_ROUTES[stored];
      if (!route) return;
      if (routeMatches(location.pathname, route)) return;
      navigate(route);
    } catch {
      /* ignore */
    }
    // One-shot sync on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, []);

  return null;
}
