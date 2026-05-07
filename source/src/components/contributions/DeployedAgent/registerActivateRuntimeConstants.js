/** Dummy runtime targets for Packaged / Deployed agent registration flows. */
export const RUNTIME_OPTIONS = [
  { value: "default", label: "Default", labelKey: "ppl.registerActivate.runtime.options.default" },
  { value: "kubernetes", label: "Kubernetes", labelKey: "ppl.registerActivate.runtime.options.kubernetes" },
  { value: "amazon_bedrock", label: "Amazon Bedrock", labelKey: "ppl.registerActivate.runtime.options.amazonBedrock" },
  {
    value: "azure_ai_agent_service",
    label: "Azure AI Agent Service",
    labelKey: "ppl.registerActivate.runtime.options.azureAiAgentService",
  },
  {
    value: "vertex_ai_agent_builder",
    label: "Vertex AI Agent Builder",
    labelKey: "ppl.registerActivate.runtime.options.vertexAiAgentBuilder",
  },
];
