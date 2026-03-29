import React from "react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useQuery, useLazyQuery } from "@apollo/client/react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  X, Send, Bot, User, ChevronRight, Loader2, Zap,
  CheckCircle2, ArrowLeft, Sparkles,
} from "lucide-react";
import { enrichAgent } from "@/data/accenturePplAgents";
import { FetchChatHistory, InvokeAgentRuntime } from "../../helpers/GraphQL/Queries"
import { useSelector } from 'react-redux';
import { accent, p, usePPLTheme } from "./PPLThemeContext";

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

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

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

  return `I can help you with **${agent.name}**. Here's what I know:

  • **Department:** ${agent.department}
  • **Rating:** ${agent.rating}/5
  • **Usage:** ${agent.usageCount ? agent.usageCount.toLocaleString() : "N/A"} runs
  • **Badges:** ${agent.badges?.join(", ") || "None"}
  
  Ask me about capabilities, integrations, use cases, or say **"Run"** to execute the agent.`;
}


/* ── Component ── */
export default function AgentChatCanvas({ agent, light, onClose }) {
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const t = p(theme);
  const a = accent(theme);
  const isLight = theme !== "dark";
  const enriched = useMemo(() => enrichAgent(agent, 0), [agent]);
  const flowSteps = useMemo(() => buildFlowSteps(agent), [agent]);
  const suggestedQuestions = useMemo(() => getSuggestedQuestions(agent), [agent]);
  const isSequence = flowSteps.length > 1;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [flowIndex, setFlowIndex] = useState(isSequence ? 0 : -1); // -1 = freeform
  const [flowMode, setFlowMode] = useState(isSequence);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const [userPrompt, setUserPrompt] = useState("");
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const { sessionId } = useSelector((state) => state?.UserReducer);
  const [assistantMessages, setAssistantMessages] = useState([]);
  const [nextPrompts, setNextPrompts] = useState([]);

  const { data: chatHistoryData, loading, error } = useQuery(FetchChatHistory, {
    variables: {
      sessionId: sessionId,
      assetId: agent?.asset_id,
      username: enterpriseId,
    },
    skip: !sessionId || !enterpriseId || !agent?.asset_id,
  });
  const [invokeAgentRuntime, { loading: agentLoading }] = useLazyQuery(InvokeAgentRuntime);

  useEffect(() => {
    if (!chatHistoryData?.fetchChatHistory) return;

    const { statusCode, data } = chatHistoryData.fetchChatHistory;

    if (statusCode === 200 && Array.isArray(data) && data.length > 0) {
      const session = data[0];

      const allMessages = session.conversation.map((msg) => ({
        id: uid(),
        role: msg.role,
        content: msg.content,
        timestamp: new Date(),
      }));

      setMessages(allMessages);
      setNextPrompts(session.nextPrompt.length ? session.nextPrompt : suggestedQuestions);
      setFlowMode(false);
      setFlowIndex(-1);
    }
  }, [chatHistoryData, suggestedQuestions]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  // Initial greeting
  useEffect(() => {
    const greeting = {
      id: uid(),
      role: "assistant",
      content: isSequence
        ? `👋 Welcome! I'm **${agent.name}** — your AI assistant for ${agent.department}.\n\n${enriched.about}\n\nLet's walk through the setup. ${flowSteps[0]?.question}`
        : `👋 Hi! I'm **${agent.name}** — your AI assistant for ${agent.department}.\n\n${enriched.about}\n\nHow can I help you today?`,
      timestamp: new Date(),
    };
    setFlowIndex(isSequence ? 0 : -1);
    setInput("");
    setIsTyping(false);
  }, [agent, enriched.about, flowSteps, isSequence]);

  const addMessage = useCallback(async (content) => {
    if (!content.trim()) return;

    const userMsg = {
      id: uid(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      // CALL GRAPHQL HERE
      const { data } = await invokeAgentRuntime({
        variables: {
          assetId: agent.asset_id,
          agentRuntimeType: agent.runtime,
          username: enterpriseId,
          userPrompt: content,
          sessionId: sessionId,
        },
      });

      // adjust this path based on your API response shape
      const responseText =
        data?.invokeAgentRuntime?.data?.agentResponse ||
        "No response received";

      const newNextPrompts =
        data?.invokeAgentRuntime?.data?.nextPrompt || []; // if available

      setNextPrompts(newNextPrompts);
      const assistantMsg = {
        id: uid(),
        role: "assistant",
        content: responseText,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMsg]);

    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          content: "Failed to get response from agent runtime.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }, [agent, enterpriseId, sessionId, invokeAgentRuntime]);

  const handleSubmit = (e) => {
    e.preventDefault();
    addMessage(input);
  };

  const currentOptions = flowMode && flowIndex >= 0 && flowIndex < flowSteps.length
    ? flowSteps[flowIndex].options
    : null;

  // Theme colors
  const bg = isLight ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_30%_6%)]";
  const cardBg = isLight ? "bg-white" : "bg-[hsl(200_25%_10%)]";
  const border = isLight ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]";
  const textPrimary = isLight ? "text-[hsl(200_30%_15%)]" : "text-white";
  const textSecondary = isLight ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]";
  const textMuted = isLight ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]";
  const inputBg = isLight ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]";
  const inputBorder = isLight ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]";
  const accentColor = a.color;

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
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${a.solidBg}`}>
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>{agent.name}</h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {flowMode && (
              <div className={`flex items-center gap-1.5 text-xs ${textMuted} px-3 py-1 rounded-full border ${border}`}>
                <Sparkles className="h-3 w-3" style={{ color: accentColor }} />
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
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
                >
                  {msg.role === "assistant" && (
                    <div className={`h-8 w-8 rounded-lg flex-shrink-0 flex items-center justify-center mt-1 ${a.solidBg}`}>
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                  )}
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "text-white rounded-br-md"
                      : `${cardBg} border ${border} ${textPrimary} rounded-bl-md`
                  }`}
                  style={msg.role === "user" ? { background: "teal" } : undefined}
                  >
                    <RenderMarkdown text={msg.content} />
                  </div>
                  {msg.role === "user" && (
                    <div className={`h-8 w-8 rounded-lg flex-shrink-0 flex items-center justify-center mt-1 ${isLight ? "bg-[hsl(200_15%_90%)]" : "bg-[hsl(200_25%_18%)]"}`}>
                      <User className="h-4 w-4" style={{ color: accentColor }} />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {isTyping && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                <div className={`h-8 w-8 rounded-lg flex-shrink-0 flex items-center justify-center ${a.solidBg}`}>
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className={`rounded-2xl rounded-bl-md px-4 py-3 ${cardBg} border ${border}`}>
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <motion.div key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                        className="h-2 w-2 rounded-full" style={{ background: accentColor }}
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

            {/* Suggested questions (shown when few messages) */}
            {!currentOptions && !isTyping && (nextPrompts.length > 0 || messages.length <= 1) && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="pb-3">
                <p className={`text-xs font-medium ${textMuted} mb-2`}>
                  Suggested questions</p>

                <div className="flex flex-wrap gap-2">
                  {nextPrompts.map(q => (
                    <button key={q} onClick={() => addMessage(q)}
                      className={`px-3.5 py-2 rounded-xl text-xs border transition-all hover:scale-[1.02] ${border} ${cardBg} ${textSecondary} hover:border-[hsl(187_100%_27%/0.5)]`}
                    >
                    <ChevronRight className="h-3.5 w-3.5 inline mr-1.5" style={{ color: "teal" }} />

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
                : tr("ppl.chat.askAnything", { defaultValue: "Ask {{name}} anything...", name: agent.name })}
              className={`flex-1 h-11 px-4 rounded-xl ${inputBg} border ${inputBorder} text-sm ${textPrimary} placeholder:${textMuted} focus:outline-none focus:ring-2 ${a.focusRing} transition-all`}
              disabled={isTyping}
            />
            <button type="submit" disabled={!input.trim() || isTyping}
              className={`h-11 w-11 rounded-xl flex items-center justify-center text-white transition-all ${a.solidBg} ${a.solidHover} disabled:opacity-40`}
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
function renderLinkifiedText(text, keyPrefix) {
  const s = String(text ?? "");
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = s.split(urlRegex);

  return parts.map((part, idx) => {
    // Odd indices are URL matches because split keeps capture groups
    if (idx % 2 === 1) {
      let url = part;
      let trailing = "";

      // Strip common trailing punctuation but keep it in output
      while (url && /[),.;:!?]+$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }

      if (!url) return part;

      return (
        <React.Fragment key={`${keyPrefix}-url-${idx}`}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="underline hover:opacity-80 break-all"
          >
            {url}
          </a>
          {trailing}
        </React.Fragment>
      );
    }

    return part;
  });
}

function RenderMarkdown({ text }) {
  const normalizedText = String(text ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n");
  const lines = normalizedText.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2" />;

        // Markdown image: ![alt](url)
        const imageMatch = line
          .trim()
          .match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
        if (imageMatch) {
          const alt = imageMatch[1] || "image";
          const src = imageMatch[2];
          return (
            <div key={i} className="my-2">
              <img src={src} alt={alt} className="max-w-full h-auto rounded-lg" />
            </div>
          );
        }

        // Bold
        const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={j}>
                {renderLinkifiedText(part.slice(2, -2), `${i}-${j}-b`)}
              </strong>
            );
          }
          // Italic
          const italicParts = part
            .split(/(\*[^*]+\*)/g)
            .flatMap((ip, k) => {
              if (
                ip.startsWith("*") &&
                ip.endsWith("*") &&
                !ip.startsWith("**")
              ) {
                return (
                  <em key={k}>
                    {renderLinkifiedText(ip.slice(1, -1), `${i}-${j}-${k}-i`)}
                  </em>
                );
              }
              return renderLinkifiedText(ip, `${i}-${j}-${k}-t`);
            });
          return <span key={j}>{italicParts}</span>;
        });

        if (line.startsWith("• ") || line.startsWith("- ")) {
          return <div key={i} className="pl-3 flex gap-1.5"><span className="opacity-50">•</span><span>{parts}</span></div>;
        }
        return <div key={i}>{parts}</div>;
      })}
    </div>
  );
}