import React from "react";
import { RegisterActivateTab } from "@/components/contributions/RegisterActivateTab";

export default function PPLReInventedRegisterActivate({user}) {
  return (
    <div style={{ "--primary": "187 100% 27%", "--primary-foreground": "0 0% 100%", "--ring": "187 100% 27%" }}>
      <RegisterActivateTab baseRoute = "/ppl-reinv-engineering" user ={user} />
    </div>
  );
}

