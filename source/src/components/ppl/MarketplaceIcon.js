import React from "react";
import marketplaceIcon from "../../helpers/asset/image/marketplace.png";

export default function MarketplaceIcon({ className = "h-5 w-5" }) {
  return <img src={marketplaceIcon} alt="" aria-hidden="true" className={className} />;
}