import React from "react";
import { useOutletContext } from "react-router-dom";

import HubTab from "@/components/ppl/PPLReInventedHubTab";
import TowerTab from "@/components/ppl/PPLReInventedTowerTab";

export function PPLReInventedHubRoute() {
  const { light } = useOutletContext();
  return (
    <div className={`hub-root ${light ? "hub-light" : ""}`}>
      <HubTab light={light} />
    </div>
  );
}

export function PPLReInventedTowerRoute() {
  const { light } = useOutletContext();
  return (
    <div className={`tower-root ${light ? "tower-light" : ""}`}>
      <TowerTab light={light} />
    </div>
  );
}

