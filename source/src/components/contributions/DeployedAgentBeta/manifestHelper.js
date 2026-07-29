import deployedAgentBetaManifestTemplate
  from "@/helpers/asset/files/deployed-agent-beta-manifest-template.json";

export const downloadDeployedAgentBetaManifest = () => {
  const blob = new Blob(
    [JSON.stringify(deployedAgentBetaManifestTemplate, null, 2)],
    {
      type: "application/json",
    }
  );

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "deployed-agent-beta-manifest-template.json";
  anchor.click();

  URL.revokeObjectURL(url);
};