const DEPLOYED_AGENT_BETA_TEMPLATE_URL = new URL(
  "../../../helpers/asset/files/deployed-agent-beta-manifest-template.txt",
  import.meta.url
);

export const downloadDeployedAgentBetaManifest = async () => {
  try {
    const response = await fetch(
      DEPLOYED_AGENT_BETA_TEMPLATE_URL,
      {
        cache: "no-cache",
      }
    );
    if (!response.ok) {
      throw new Error("Template fetch failed");
    }
    const text = await response.text();
    const blob = new Blob(
      [text],
      {
        type: "application/json;charset=utf-8",
      }
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      "deployed-agent-beta-manifest-template.json";
    anchor.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error(
      "Failed to download beta template",
      error
    );
  }
};