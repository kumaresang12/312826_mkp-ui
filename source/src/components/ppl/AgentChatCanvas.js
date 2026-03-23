import React from "react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  X, Send, Bot, User, ChevronRight, Loader2, Zap,
  CheckCircle2, ArrowLeft, Sparkles,
} from "lucide-react";
import { enrichAgent } from "@/data/accenturePplAgents";
// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;
/* ── Types ── */
/**
 * @typedef {'user'|'assistant'|'system'} ChatRole
 * @typedef {{ id: string, role: ChatRole, content: string, timestamp: Date, typing?: boolean }} ChatMessage
 * @typedef {{ label: string, description: string, question: string, options: string[] }} FlowStep
 */
/* ── Helpers ── */
const uid = () => Math.random().toString(36).slice(2, 10);
const getAgentEndpoint = (agent) =>
  String(agent?.agentEndpoint || agent?.agent_endpoint || "").trim();
const formatEndpointResult = (text) => {
  const raw = String(text || "").trim();
  if (!raw) return "No response received from endpoint.";
  try {
    const parsed = JSON.parse(raw);
    const review = String(parsed?.review || "").trim();
    const usage = parsed?.usage || {};
    const summaryLines = [
      `**Status:** ${parsed?.status || "unknown"}`,
      parsed?.merge_verdict ? `**Merge Verdict:** ${parsed.merge_verdict}` : "",
      parsed?.pr_url ? `**PR URL:** ${parsed.pr_url}` : "",
    ].filter(Boolean);
    const usageLines = [
      Number.isFinite(usage?.files_reviewed) ? `• Files reviewed: ${usage.files_reviewed}` : "",
      Number.isFinite(usage?.input_tokens) ? `• Input tokens: ${usage.input_tokens}` : "",
      Number.isFinite(usage?.output_tokens) ? `• Output tokens: ${usage.output_tokens}` : "",
      Number.isFinite(usage?.total_tokens) ? `• Total tokens: ${usage.total_tokens}` : "",
      usage?.cost ? `• Cost: ${usage.cost}` : "",
    ].filter(Boolean);

    if (review) {
      return [
        "## Code Review Result",
        ...summaryLines,
        "",
        review,
        usageLines.length ? "\n**Usage**\n" + usageLines.join("\n") : "",
      ].filter(Boolean).join("\n");
    }

    return `Endpoint response:\n\n\`\`\`json\n${JSON.stringify(parsed, null, 2)}\n\`\`\``;
  } catch {
    return `Endpoint response:\n\n${raw}`;
  }
};
/** Build conversational flow steps from agent data */
function buildFlowSteps(agent) {
  const enriched = enrichAgent(agent, 0);
  /** @type {FlowStep[]} */
  const steps = [];
  // Step from inputs
  (enriched.inputs || []).forEach(inp => {
    steps.push({
      label: inp.title,
      description: inp.description,
      question: `Please select your **${inp.title}**: ${inp.description}`,
      options: inp.options,
    });
  });
  // Confirmation step
  steps.push({
    label: "Confirm & Run",
    description: "Review your selections and run the agent",
    question: "Great — I have all the inputs. Ready to run the analysis?",
    options: ["Yes, run now", "Let me adjust"],
  });
  return steps;
}
/** Generate suggested / pre-populated questions */
function getSuggestedQuestions(agent) {
  const enriched = enrichAgent(agent, 0);
  return [
    `What does ${agent.name} do?`,
    `Show me the capabilities of this agent`,
    `What integrations does it connect to?`,
    ...(enriched.useCases || []).slice(0, 2).map(uc => `Tell me about: ${uc}`),
  ].slice(0, 5);
}
/** Simulate agent responses */
function generateResponse(agent, userMsg) {
  const enriched = enrichAgent(agent, 0);
  const lower = userMsg.toLowerCase();
  if (lower.includes("what does") || lower.includes("about this agent") || lower.includes("do?")) {
    return `**${agent.name}**\n\n${enriched.about}\n\n**Department:** ${agent.department}\n**Provider:** ${enriched.provider} · **Model:** ${enriched.model}\n**Rating:** ${"⭐".repeat(Math.round(agent.rating))} (${agent.rating})`;
  }
  if (lower.includes("capabilit")) {
    return `**Capabilities of ${agent.name}:**\n\n${(enriched.capabilities || []).map(c => `• ${c}`).join("\n")}\n\n**Performance:**\n${(enriched.performanceStats || []).map(s => `• ${s.label}: **${s.value}**`).join("\n")}`;
  }
  if (lower.includes("integrat") || lower.includes("connect")) {
    return `**${agent.name}** integrates with:\n\n${agent.integrations.map(i => `• **${i}**`).join("\n")}\n\nThese connections allow real-time data flow and automated workflows across your enterprise systems.`;
  }
  if (lower.includes("use case") || lower.includes("tell me about")) {
    return `**Use Cases:**\n\n${(enriched.useCases || []).map(u => `• ${u}`).join("\n")}\n\n**Cost:** ${enriched.cost}\n**Status:** ${enriched.status}`;
  }
  if (lower.includes("yes, run") || lower.includes("run now")) {
    return `✅ **Agent run initiated!**\n\nI'm now executing **${agent.name}** with your specified parameters.\n\n**Progress:**\n• ✓ Authenticating & verifying policies\n• ✓ Connecting to ${agent.integrations.slice(0, 2).join(", ")}\n• ✓ Running AI inference pipeline\n• ✓ Validating results\n\n**Run completed successfully** in 4.2s\n\n**Results Summary:**\n${(enriched.outputs || []).map(o => `• **${o.title}:** ${o.options[0]}`).join("\n")}`;
  }
  if (lower.includes("let me adjust") || lower.includes("adjust")) {
    return "No problem! Let me know what you'd like to change and I'll update the parameters.";
  }
  return `I can help you with **${agent.name}**. Here's what I know:\n\n• **Department:** ${agent.department}\n• **Rating:** ${agent.rating}/5\n• **Usage:** ${agent.usageCount.toLocaleString()} runs\n• **Badges:** ${agent.badges.join(", ")}\n\nAsk me about capabilities, integrations, use cases, or say **"Run"** to execute the agent.`;
}
/* ── Component ── */
export default function AgentChatCanvas({ agent, light, onClose }) {
  const { t: tr } = useTranslation();
  const enriched = useMemo(() => enrichAgent(agent, 0), [agent]);
  const flowSteps = useMemo(() => buildFlowSteps(agent), [agent]);
  const suggestedQuestions = useMemo(() => [], []);
  const isSequence = flowSteps.length > 1;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [payloadDraft, setPayloadDraft] = useState({ pr_url: "", username: "", token: "" });
  const [activeField, setActiveField] = useState("pr_url");
  const [flowIndex, setFlowIndex] = useState(isSequence ? 0 : -1); // -1 = freeform
  const [flowMode, setFlowMode] = useState(isSequence);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);
  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);
  // Initial greeting
  useEffect(() => {
    const greeting = {
      id: uid(),
      role: "assistant",
      content: `👋 Welcome! I'm **${agent.name}**.\n\nPlease enter **pr_url** to start.`,
      timestamp: new Date(),
    };
    setMessages([greeting]);
    setPayloadDraft({ pr_url: "", username: "", token: "" });
    setActiveField("pr_url");
    setFlowMode(false);
    setFlowIndex(-1);
    setInput("");
    setIsTyping(false);
  }, [agent]);
  const addMessage = useCallback(async (content) => {
    if (!content.trim()) return;
    const userMsg = {
      id: uid(), role: "user", content, timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);
    let response;
    const endpoint = getAgentEndpoint(agent);
    if (activeField === "pr_url") {
      setPayloadDraft((prev) => ({ ...prev, pr_url: content.trim() }));
      setActiveField("username");
      response = "Got it. Now please enter **username**.";
    } else if (activeField === "username") {
      setPayloadDraft((prev) => ({ ...prev, username: content.trim() }));
      setActiveField("token");
      response = "Thanks. Now please enter **token**.";
    } else if (endpoint) {
      try {
        const requestPayload = {
          pr_url: payloadDraft.pr_url,
          username: payloadDraft.username || "root",
          token: content.trim(),
        };
        const requestOptions = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
          redirect: "follow",
        };
        const endpointResponse = await fetch(endpoint, requestOptions);
        const endpointResultText = await endpointResponse.text();
        if (!endpointResponse.ok) {
          throw new Error(endpointResultText || `Request failed with status ${endpointResponse.status}`);
        }
        response = formatEndpointResult(endpointResultText);
      } catch (error) {
        response = `Unable to call endpoint.\n\n${error?.message || "Unknown error"}`;
      }
      setPayloadDraft({ pr_url: "", username: "", token: "" });
      setActiveField("pr_url");
      response = `${response}\n\nEnter **pr_url** to run another request.`;
    } else {
      response = "Agent endpoint is not configured.";
      setPayloadDraft({ pr_url: "", username: "", token: "" });
      setActiveField("pr_url");
    }
    const assistantMsg = {
      id: uid(), role: "assistant", content: response, timestamp: new Date(),
    };
    setIsTyping(false);
    setMessages(prev => [...prev, assistantMsg]);
  }, [agent, activeField, payloadDraft]);
  const handleSubmit = (e) => {
    e.preventDefault();
    addMessage(input);
  };
  const currentOptions = flowMode && flowIndex >= 0 && flowIndex < flowSteps.length
    ? flowSteps[flowIndex].options
    : null;
  // Theme colors
  const bg = light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_30%_6%)]";
  const cardBg = light ? "bg-white" : "bg-[hsl(200_25%_10%)]";
  const border = light ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]";
  const textPrimary = light ? "text-[hsl(200_30%_15%)]" : "text-white";
  const textSecondary = light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]";
  const textMuted = light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]";
  const inputBg = light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]";
  const inputBorder = light ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]";
  const teal = "hsl(187 100% 27%)";
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`fixed inset-0 z-[100] ${bg} flex flex-col`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between h-14 px-6 border-b ${border} ${cardBg}`}>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className={`h-8 w-8 rounded-lg flex items-center justify-center ${textSecondary} hover:opacity-70 transition-opacity`}>
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: teal }}>
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>{agent.name}</h2>
              <p className={`text-xs ${textMuted}`}>{agent.department} · {enriched.provider} · {enriched.model}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {flowMode && (
              <div className={`flex items-center gap-1.5 text-xs ${textMuted} px-3 py-1 rounded-full border ${border}`}>
                <Sparkles className="h-3 w-3" style={{ color: teal }} />
                {tr("common.step", { defaultValue: "Step" })} {flowIndex + 1}/{flowSteps.length}
              </div>
            )}
            <button onClick={onClose}
              className={`h-8 w-8 rounded-lg flex items-center justify-center ${textSecondary} hover:opacity-70 transition-opacity`}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 md:px-0">
          <div className="max-w-2xl mx-auto py-6 space-y-4">
            <AnimatePresence>
              {messages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
                >
                  {msg.role === "assistant" && (
                    <div className="h-8 w-8 rounded-lg flex-shrink-0 flex items-center justify-center mt-1" style={{ background: teal }}>
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                  )}
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed break-words overflow-hidden ${
                    msg.role === "user"
                      ? "text-white rounded-br-md"
                      : `${cardBg} border ${border} ${textPrimary} rounded-bl-md`
                  }`}
                  style={msg.role === "user" ? { background: teal } : undefined}
                  >
                    <RenderMarkdown text={msg.content} />
                  </div>
                  {msg.role === "user" && (
                    <div className={`h-8 w-8 rounded-lg flex-shrink-0 flex items-center justify-center mt-1 ${light ? "bg-[hsl(200_15%_90%)]" : "bg-[hsl(200_25%_18%)]"}`}>
                      <User className="h-4 w-4" style={{ color: teal }} />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            {/* Typing indicator */}
            {isTyping && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                <div className="h-8 w-8 rounded-lg flex-shrink-0 flex items-center justify-center" style={{ background: teal }}>
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className={`rounded-2xl rounded-bl-md px-4 py-3 ${cardBg} border ${border}`}>
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <motion.div key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                        className="h-2 w-2 rounded-full" style={{ background: teal }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
        {/* Quick Options / Suggested Questions */}
        <div className="px-4 md:px-0">
          <div className="max-w-2xl mx-auto">
            {/* Flow options */}
            {currentOptions && !isTyping && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap gap-2 pb-3">
                {currentOptions.map(opt => (
                  <button key={opt} onClick={() => addMessage(opt, false)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all hover:scale-[1.02] ${border} ${cardBg} ${textPrimary} hover:border-[hsl(187_100%_27%/0.5)]`}
                  >
                    <ChevronRight className="h-3.5 w-3.5 inline mr-1.5" style={{ color: teal }} />
                    {opt}
                  </button>
                ))}
              </motion.div>
            )}
            {/* Suggested questions (shown when few messages) */}
            {suggestedQuestions.length > 0 && messages.length <= 1 && !currentOptions && !isTyping && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="pb-3">
                <p className={`text-xs font-medium ${textMuted} mb-2`}>{tr("ppl.chat.suggestedQuestions", { defaultValue: "Suggested questions" })}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestedQuestions.map(q => (
                    <button key={q} onClick={() => addMessage(q)}
                      className={`px-3.5 py-2 rounded-xl text-xs border transition-all hover:scale-[1.02] ${border} ${cardBg} ${textSecondary} hover:border-[hsl(187_100%_27%/0.5)]`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
        {/* Input */}
        <div className={`border-t ${border} ${cardBg} px-4 py-3`}>
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={flowMode
                ? tr("ppl.chat.typeAnswerOrClickOption", { defaultValue: "Type your answer or click an option..." })
                : activeField === "pr_url"
                  ? tr("ppl.chat.prUrlPlaceholder", { defaultValue: "Paste pr_url and click send..." })
                  : activeField === "username"
                    ? tr("ppl.chat.usernamePlaceholder", { defaultValue: "Enter username and click send..." })
                    : tr("ppl.chat.tokenPlaceholder", { defaultValue: "Paste token and click send..." })}
              className={`flex-1 h-11 px-4 rounded-xl ${inputBg} border ${inputBorder} text-sm ${textPrimary} placeholder:${textMuted} focus:outline-none focus:ring-2 focus:ring-[hsl(187_100%_27%/0.3)] transition-all`}
              disabled={isTyping}
            />
            <button type="submit" disabled={!input.trim() || isTyping}
              className="h-11 w-11 rounded-xl flex items-center justify-center text-white transition-all hover:opacity-90 disabled:opacity-40"
              style={{ background: teal }}
            >
              {isTyping ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
/* ── Simple inline markdown renderer ── */
function RenderMarkdown({ text }) {
  const lines = text.split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].trim().startsWith("```")) {
      const fence = lines[i].trim();
      const lang = fence.replace(/```/g, "").trim();
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", lang, content: codeLines.join("\n") });
      continue;
    }
    const paragraphLines = [];
    while (i < lines.length && !lines[i].trim().startsWith("```")) {
      paragraphLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "text", content: paragraphLines.join("\n") });
  }

  return (
    <div className="space-y-1">
      {blocks.map((block, blockIndex) => {
        if (block.type === "code") {
          return (
            <pre
              key={`code-${blockIndex}`}
              className="rounded-md border bg-black/80 text-white p-3 text-xs overflow-x-auto whitespace-pre-wrap break-words"
            >
              <code>{block.content}</code>
            </pre>
          );
        }
        return block.content.split("\n").map((line, i) => {
          const key = `text-${blockIndex}-${i}`;
          if (!line.trim()) return <div key={key} className="h-2" />;
          const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return <strong key={j}>{part.slice(2, -2)}</strong>;
            }
            const italicParts = part.split(/(\*[^*]+\*)/g).map((ip, k) => {
              if (ip.startsWith("*") && ip.endsWith("*") && !ip.startsWith("**")) {
                return <em key={k}>{ip.slice(1, -1)}</em>;
              }
              return ip;
            });
            return <span key={j}>{italicParts}</span>;
          });
          if (line.startsWith("• ") || line.startsWith("- ")) {
            return <div key={key} className="pl-3 flex gap-1.5 break-words"><span className="opacity-50">•</span><span>{parts}</span></div>;
          }
          return <div key={key} className="break-words whitespace-pre-wrap">{parts}</div>;
        });
      })}
    </div>
  );
}