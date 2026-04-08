import { decryptText } from "./en-dec";

const ENCRYPTED_CLIENT_ID = "oDJ9ehb2qZPk3VSHdIs5iR2HDWQYjy5c7eMiCe1AwSblno8NORZlnOZ72dCMcY6j8KdAlg==";
const ENCRYPTED_TENANT_ID = "p2pxfRT7qpXkgVmMIYs5ixmCDT4YhnNc7OEkCeZBwirnxNNfVTOb3vP8vSD6OBGY9i6jlg==";
// const apiScope = readEnv("VITE_API_SCOPE") ?? readEnv("API_SCOPE");
const redirectBase = "https://ppl-reinvention-demo.gvsmb.com";

const redirectUri = redirectBase.endsWith("/") ? redirectBase : `${redirectBase}/`;

export async function getMsalConfig() {
  const [clientId, tenantId] = await Promise.all([decryptText(ENCRYPTED_CLIENT_ID), decryptText(ENCRYPTED_TENANT_ID)]);

  const msalConfig = {
    auth: {
      clientId,
      authority: `https://login.microsoftonline.com/${tenantId}`,
      redirectUri,
      navigateToLoginRequestUrl: true,
    },
    cache: {
      cacheLocation: "sessionStorage",
      storeAuthStateInCookie: false,
    },
  };

  return { msalConfig, tenantId, clientId, redirectUri };
}

export const defaultTokenRequestScope = {
  scopes: ["User.Read", "profile"].filter(Boolean),
};

// export const apiTokenRequestScope: SilentRequest = {
//   scopes: apiScope ? [apiScope] : [],
//   forceRefresh: false,
// };

export const graphConfig = {
  graphPhotoEndpoint: "https://graph.microsoft.com/v1.0/me/photo/$value",
  graphUserPhotoEndpoint: "https://graph.microsoft.com/v1.0/users/###oid###/photo/$value",
  graphAboutEndpoint: "https://graph.microsoft.com/v1.0/me?$select=displayName,mail,jobTitle,officeLocation",
};
