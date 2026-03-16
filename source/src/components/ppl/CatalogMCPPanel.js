import React from "react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  Server, Copy, CheckCircle2, ExternalLink, Shield, Globe,
  Code2, Terminal, FileJson, Plug, X, ChevronDown, ChevronRight,
} from "lucide-react";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const tk = (light) => ({
  cardBg: light ? "bg-white" : "bg-[hsl(200_25%_10%)]",
  border: light ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]",
  textPrimary: light ? "text-[hsl(200_30%_15%)]" : "text-white",
  textSecondary: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
  textMuted: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]",
  codeBg: light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_30%_6%)]",
  codeBorder: light ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]",
});

const SERVER_URL = "https://ppl-catalog-mcp.lovable.app/mcp";

const mcpConfigs = {
  vscodeCopilot: {
    label: "VS Code (GitHub Copilot)",
    icon: Code2,
    filename: ".vscode/mcp.json",
    config: JSON.stringify({
      servers: {
        "ppl-agent-catalog": {
          type: "http",
          url: SERVER_URL,
          headers: {
            "x-api-key": "${PPL_CATALOG_API_KEY}",
          },
        },
      },
    }, null, 2),
  },
  cursor: {
    label: "Cursor",
    icon: Terminal,
    filename: ".cursor/mcp.json",
    config: JSON.stringify({
      mcpServers: {
        "ppl-agent-catalog": {
          url: SERVER_URL,
          headers: {
            "x-api-key": "${PPL_CATALOG_API_KEY}",
          },
        },
      },
    }, null, 2),
  },
  windsurf: {
    label: "Windsurf",
    icon: Terminal,
    filename: ".codeium/windsurf/mcp_config.json",
    config: JSON.stringify({
      mcpServers: {
        "ppl-agent-catalog": {
          serverUrl: SERVER_URL,
          headers: {
            "x-api-key": "${PPL_CATALOG_API_KEY}",
          },
        },
      },
    }, null, 2),
  },
  claudeDesktop: {
    label: "Claude Desktop",
    icon: Terminal,
    filename: "claude_desktop_config.json",
    config: JSON.stringify({
      mcpServers: {
        "ppl-agent-catalog": {
          command: "npx",
          args: ["-y", "mcp-remote", SERVER_URL],
          env: {
            PPL_CATALOG_API_KEY: "<your-api-key>",
          },
        },
      },
    }, null, 2),
  },
};

const availableTools = [
  { name: "list_agents", description: "List all agents in the catalog with optional filtering by department, category, or status" },
  { name: "get_agent_details", description: "Get full details of a specific agent including performance stats, inputs, outputs, pricing" },
  { name: "search_agents", description: "Search agents by name, description, capabilities, or use cases" },
  { name: "get_catalog_schema", description: "Returns the full JSON schema of the agent catalog for integration" },
  { name: "get_agent_execution_config", description: "Get the execution configuration and required inputs for running an agent" },
  { name: "get_departments", description: "List all available departments and their agent counts" },
];

export default function CatalogMCPPanel({ light, onClose }) {
  const { t: tr } = useTranslation();
  const t = tk(light);
  const [copiedKey, setCopiedKey] = useState(null);
  const [expandedConfig, setExpandedConfig] = useState("vscodeCopilot");
  const [expandedTools, setExpandedTools] = useState(false);

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97 }}
        className={`w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl ${t.cardBg} border ${t.border} shadow-2xl`}
      >
        {/* Header */}
        <div className={`sticky top-0 z-10 ${t.cardBg} border-b ${t.border} px-6 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[hsl(187_100%_27%)] flex items-center justify-center">
              <Server className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${t.textPrimary}`}>{tr("ppl.mcp.title", { defaultValue: "Catalog MCP Server" })}</h2>
              <p className={`text-xs ${t.textMuted}`}>{tr("ppl.mcp.subtitle", { defaultValue: "Connect your IDE or AI assistant to the PPL Agent Catalog" })}</p>
            </div>
          </div>
          <button onClick={onClose} className={`h-8 w-8 rounded-lg flex items-center justify-center ${t.textSecondary} hover:opacity-80 transition-opacity`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Overview */}
          <div className={`rounded-xl ${t.codeBg} border ${t.codeBorder} p-4`}>
            <div className="flex items-start gap-3">
              <Globe className="h-5 w-5 text-[hsl(187_100%_35%)] mt-0.5 flex-shrink-0" />
              <div>
                <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.mcp.whatIsTitle", { defaultValue: "What is Catalog MCP?" })}</p>
                <p className={`text-xs ${t.textSecondary} leading-relaxed`}>
                  The Catalog MCP (Model Context Protocol) server exposes the entire PPL Agent Catalog as a set of tools
                  that AI assistants and IDEs can consume. Teams can browse, search, and get agent details directly from
                  VS Code, Cursor, Windsurf, Claude Desktop, or any MCP-compatible client — without leaving their workflow.
                </p>
              </div>
            </div>
          </div>

          {/* Server Endpoint */}
          <div>
            <p className={`text-xs font-semibold ${t.textMuted} uppercase tracking-wider mb-2`}>{tr("ppl.mcp.serverEndpoint", { defaultValue: "Server Endpoint" })}</p>
            <div className={`flex items-center gap-2 ${t.codeBg} border ${t.codeBorder} rounded-lg px-4 py-2.5`}>
              <Plug className="h-4 w-4 text-[hsl(187_100%_35%)] flex-shrink-0" />
              <code className={`text-sm ${t.textPrimary} flex-1 font-mono`}>{SERVER_URL}</code>
              <button onClick={() => handleCopy(SERVER_URL, "endpoint")}
                className="h-7 w-7 rounded flex items-center justify-center text-[hsl(187_100%_35%)] hover:bg-[hsl(187_100%_27%/0.1)] transition-colors">
                {copiedKey === "endpoint" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Client Configurations */}
          <div>
            <p className={`text-xs font-semibold ${t.textMuted} uppercase tracking-wider mb-3`}>{tr("ppl.mcp.clientConfigurations", { defaultValue: "Client Configurations" })}</p>
            <div className="space-y-2">
              {Object.entries(mcpConfigs).map(([key, cfg]) => (
                <div key={key} className={`rounded-xl border ${t.border} overflow-hidden`}>
                  <button
                    onClick={() => setExpandedConfig(expandedConfig === key ? null : key)}
                    className={`w-full flex items-center justify-between px-4 py-3 ${t.textPrimary} hover:bg-[hsl(187_100%_27%/0.04)] transition-colors`}
                  >
                    <div className="flex items-center gap-3">
                      <cfg.icon className="h-4 w-4 text-[hsl(187_100%_35%)]" />
                      <span className="text-sm font-medium">{cfg.label}</span>
                      <span className={`text-[10px] ${t.textMuted} font-mono`}>{cfg.filename}</span>
                    </div>
                    {expandedConfig === key ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  <AnimatePresence>
                    {expandedConfig === key && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className={`px-4 pb-3`}>
                          <div className={`relative rounded-lg ${t.codeBg} border ${t.codeBorder} p-3`}>
                            <button onClick={() => handleCopy(cfg.config, key)}
                              className="absolute top-2 right-2 h-7 w-7 rounded flex items-center justify-center text-[hsl(187_100%_35%)] hover:bg-[hsl(187_100%_27%/0.1)] transition-colors">
                              {copiedKey === key ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                            <pre className={`text-xs font-mono ${t.textSecondary} whitespace-pre overflow-x-auto pr-8`}>{cfg.config}</pre>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>

          {/* Available Tools */}
          <div>
            <button
              onClick={() => setExpandedTools(!expandedTools)}
              className={`flex items-center gap-2 text-xs font-semibold ${t.textMuted} uppercase tracking-wider mb-3 hover:opacity-80 transition-opacity`}
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>{tr("ppl.mcp.availableTools", { defaultValue: "Available Tools" })} ({availableTools.length})</span>
              {expandedTools ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
            <AnimatePresence>
              {expandedTools && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-2 overflow-hidden"
                >
                  {availableTools.map(tool => (
                    <div key={tool.name} className={`flex items-start gap-3 px-4 py-2.5 rounded-lg ${t.codeBg} border ${t.codeBorder}`}>
                      <Terminal className="h-3.5 w-3.5 text-[hsl(187_100%_35%)] mt-0.5 flex-shrink-0" />
                      <div>
                        <code className={`text-xs font-mono font-semibold ${t.textPrimary}`}>{tool.name}</code>
                        <p className={`text-[11px] ${t.textMuted} mt-0.5`}>{tool.description}</p>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Security Note */}
          <div className={`rounded-xl border ${t.border} p-4 flex items-start gap-3`}>
            <Shield className="h-5 w-5 text-[hsl(25_95%_53%)] mt-0.5 flex-shrink-0" />
            <div>
              <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.mcp.securityAccess", { defaultValue: "Security & Access" })}</p>
              <p className={`text-xs ${t.textSecondary} leading-relaxed`}>
                All MCP requests require an API key (<code className="font-mono text-[hsl(187_100%_35%)]">x-api-key</code>).
                API keys can be generated from <strong>Settings → API Keys</strong>.
                Access is scoped to your organization's catalog — teams will only see agents their org has access to.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
