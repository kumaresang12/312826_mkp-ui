import React from "react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useQuery } from "@apollo/client/react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  X, Send, Bot, User, ChevronRight, Loader2,
  ArrowLeft, Sparkles, Eye, EyeOff, MessageSquare, Copy, Check,
} from "lucide-react";
import { enrichAgent } from "@/data/accenturePplAgents";
import { FetchChatHistory } from "../../helpers/GraphQL/Queries";
import { apiFetch } from "@/helpers/apiFetch";
import { useSelector } from "react-redux";
import { accent, usePPLTheme } from "./PPLThemeContext";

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

/**
 * Build conversational flow steps from agent data.
 * @param {object} agent
 * @returns {FlowStep[]}
 */
function buildFlowSteps(agent) {
  const enriched = enrichAgent(agent, 0);
  /** @type {FlowStep[]} */
  const steps = [];

  (enriched.inputs || []).forEach((inp) => {
    steps.push({
      label: inp.title,
      description: inp.description,
      question: `Please select your **${inp.title}**: ${inp.description}`,
      options: inp.options,
    });
  });

  steps.push({
    label: "Confirm & Run",
    description: "Review your selections and run the agent",
    question: "Great — I have all the inputs. Ready to run the analysis?",
    options: ["Yes, run now", "Let me adjust"],
  });

  return steps;
}

/**
 * Inline animated streaming cursor — three pulsing dots appended to the end of
 * a streaming assistant message to indicate more content is on the way.
 * Renders purely inline within the text bubble; no separate bot avatar.
 * Accessibility: labelled as a status region so screen-readers announce it.
 * @param {{ accentColor: string }} props
 */
function StreamingDots({ accentColor }) {
  return (
    <span
      className="inline-flex items-center gap-[3px] ml-1.5 align-middle"
      aria-label="Streaming…"
      role="status"
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1, 0.85] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ background: accentColor }}
        />
      ))}
    </span>
  );
}

/* ── Component ── */
/**
 * Redesigned AgentChatCanvas with a split-panel layout.
 * All business logic is preserved from the original; only styles change.
 *
 * @param {{ agent: object, light: boolean, onClose: () => void }} props
 */
export default function AgentChatCanvas1({ agent, light, onClose }) {
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const isLight = theme !== "dark";
  const enriched = useMemo(() => enrichAgent(agent, 0), [agent]);
  const flowSteps = useMemo(() => buildFlowSteps(agent), [agent]);
  const isSequence = flowSteps.length > 1;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [flowIndex, setFlowIndex] = useState(isSequence ? 0 : -1);
  const [flowMode, setFlowMode] = useState(isSequence);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const { sessionId } = useSelector((state) => state?.UserReducer);
  const [nextPrompts, setNextPrompts] = useState([]);
  const [visibleFields, setVisibleFields] = useState({});
  // State for the SSE input_required event — fields array surfaced as an inline form.
  const [inputRequiredFields, setInputRequiredFields] = useState(null);
  const [inputRequiredValues, setInputRequiredValues] = useState({});
  // Tracks the ID of the assistant message currently being streamed; null when idle
  const [streamingMsgId, setStreamingMsgId] = useState(null);
  const streamingMsgIdRef = useRef(null); // ref mirror — readable inside memoized callbacks without stale closures
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const { data: chatHistoryData } = useQuery(FetchChatHistory, {
    variables: {
      sessionId,
      assetId: agent?.asset_id,
      username: enterpriseId,
      lang: selectedLanguage,
    },
    skip: !sessionId || !enterpriseId || !agent?.asset_id,
    fetchPolicy: "network-only",
    nextFetchPolicy: "network-only",
  });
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
      setNextPrompts(session.nextPrompt.length ? session.nextPrompt : []);
      setFlowMode(false);
      setFlowIndex(-1);
    }
  }, [chatHistoryData]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      // Use instant scroll during streaming — queuing many smooth-scroll animations
      // on rapid state updates causes visible jitter
      behavior: streamingMsgIdRef.current ? "instant" : "smooth",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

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
    setMessages([greeting]);
    setFlowIndex(isSequence ? 0 : -1);
    setInput("");
    setIsTyping(false);
  }, [agent, enriched.about, flowSteps, isSequence]);

  /**
   * Sends a user message to the SSE streaming endpoint and renders the response incrementally.
   *
   * SSE event handling:
   *   metadata      → validates status_code; sets next prompts on success, aborts on failure.
   *   chunk         → pushes agent_response text into the rAF character queue for smooth render.
   *   input_required → surfaces the fields array as an inline form via inputRequiredFields state.
   *   error         → cancels the rAF loop and displays the error message in the assistant bubble.
   *   done          → signals drainQueue to flush remaining chars and clear the streaming state.
   *
   * @param {string} content - The raw message content sent as user_prompt in the POST body.
   * @param {{ maskedContent?: string }} [options] - Optional display label for the user bubble.
   *   Pass maskedContent: "Details submitted" when submitting an input_required form so the
   *   chat shows a readable label instead of the raw JSON payload.
   */
  const addMessageNew = useCallback(
    async (content, { maskedContent } = {}) => {
      if (!content.trim()) return;

      const userMsg = {
        id: uid(),
        role: "user",
        content: maskedContent || content,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);
      // Dismiss any pending input_required form so it disappears when the next call starts
      setInputRequiredFields(null);
      setInputRequiredValues({});

      // Pre-create the assistant message so SSE chunks can be appended in-place
      const assistantMsgId = uid();
      setMessages((prev) => [
        ...prev,
        { id: assistantMsgId, role: "assistant", content: "", timestamp: new Date() },
      ]);
      streamingMsgIdRef.current = assistantMsgId;
      setStreamingMsgId(assistantMsgId);

      // ── Character queue ────────────────────────────────────────────────────────
      // SSE chunk events arrive in irregular bursts. Chars are pushed into a local
      // queue and drained at a fixed visual pace via requestAnimationFrame so the
      // rendered output scrolls smoothly regardless of network delivery rate.
      const charQueue = [];
      let renderedContent = "";
      let networkDone = false;
      let rafHandle = null;

      const drainQueue = () => {
        if (charQueue.length > 0) {
          // Adaptive drain rate: catch up faster when the queue is deep after a burst
          const drainCount = charQueue.length > 60 ? 3 : charQueue.length > 20 ? 2 : 1;
          renderedContent += charQueue.splice(0, drainCount).join("");
          const snap = renderedContent;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId ? { ...msg, content: snap } : msg
            )
          );
        }

        if (networkDone && charQueue.length === 0) {
          // All characters rendered — switch bubble from plain-text to full RenderMarkdown
          streamingMsgIdRef.current = null;
          setStreamingMsgId(null);
          setIsTyping(false);
          return;
        }

        rafHandle = requestAnimationFrame(drainQueue);
      };

      rafHandle = requestAnimationFrame(drainQueue);

      // Shared abort helper — used by both the error event and non-200 metadata responses
      const abortStream = (displayMessage) => {
        cancelAnimationFrame(rafHandle);
        streamingMsgIdRef.current = null;
        setStreamingMsgId(null);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, content: renderedContent || displayMessage }
              : msg
          )
        );
        setIsTyping(false);
        networkDone = true; // prevents drainQueue from resuming if it fires one more time
      };

      try {
        // apiFetch injects the Keycloak Bearer token and handles 401 refresh automatically
        const invokeRunAgentUrl = `${process.env.APP_URL}${process.env.RUN_AGENT_ENDPOINT}/invokerunagent`;
        const response = await apiFetch(
          invokeRunAgentUrl,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sessionId,
              agent_id: agent.asset_id,
              user_prompt: content,
              username: enterpriseId,
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = "";
        let streamAborted = false;

        // ── SSE parser ──────────────────────────────────────────────────────────
        // Accumulates raw bytes in sseBuffer and processes complete events delimited
        // by \n\n. Partial trailing events stay in the buffer for the next read call.
        const processSSEBuffer = () => {
          const eventBlocks = sseBuffer.split("\n\n");
          sseBuffer = eventBlocks.pop() ?? ""; // retain any partial trailing block

          for (const block of eventBlocks) {
            if (!block.trim()) continue;

            let eventType = "message";
            let dataStr = "";
            for (const line of block.split("\n")) {
              if (line.startsWith("event:")) eventType = line.slice(6).trim();
              else if (line.startsWith("data:")) dataStr = line.slice(5).trim();
            }

            if (!dataStr) continue;

            let parsed;
            try { parsed = JSON.parse(dataStr); }
            catch { continue; } // skip malformed event data

            switch (eventType) {
              case "metadata": {
                if (parsed.status_code === 200) {
                  setNextPrompts(parsed.next_prompt ?? []);
                } else {
                  abortStream(`Agent invocation failed (status ${parsed.status_code}).`);
                  streamAborted = true;
                }
                break;
              }
              case "chunk": {
                const text = parsed.agent_response ?? "";
                for (const char of text) charQueue.push(char);
                break;
              }
              case "input_required": {
                // Surface the fields array as an inline form. isTyping stays true until
                // drainQueue finishes rendering the preceding chunk text; the submit
                // button is disabled during that window so the form can't be sent early.
                const fields = parsed.fields ?? [];
                setInputRequiredFields(fields);
                setInputRequiredValues(
                  fields.reduce((acc, f) => ({ ...acc, [f.name]: "" }), {})
                );
                break;
              }
              case "error": {
                abortStream(parsed.message || "An error occurred.");
                streamAborted = true;
                break;
              }
              case "done": {
                networkDone = true;
                break;
              }
              default:
                break;
            }

            if (streamAborted) break;
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });
          processSSEBuffer();
          if (streamAborted) break;
        }

        // Flush any bytes that arrived without a trailing \n\n (e.g. last done event)
        if (!streamAborted) {
          sseBuffer += "\n\n";
          processSSEBuffer();
          if (!networkDone) networkDone = true;
        }
      } catch (err) {
        cancelAnimationFrame(rafHandle);
        streamingMsgIdRef.current = null;
        setStreamingMsgId(null);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  content:
                    renderedContent || "Failed to get streaming response from agent runtime.",
                }
              : msg
          )
        );
        setIsTyping(false);
      }
      // Success cleanup is handled by drainQueue once networkDone && charQueue is empty
    },
    [agent, enterpriseId, sessionId]
  );

  /** Handle field changes for the SSE input_required form. */
  const handleInputRequiredChange = useCallback((name, value) => {
    setInputRequiredValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  /**
   * Submit the input_required form.
   * Values are JSON-stringified and sent as the user_prompt so the backend receives
   * a structured payload. The maskedContent keeps the chat bubble readable.
   */
  const handleInputRequiredSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!inputRequiredFields?.length) return;
      const serialized = JSON.stringify(inputRequiredValues);
      setInputRequiredFields(null);
      setInputRequiredValues({});
      addMessageNew(serialized, { maskedContent: "Details submitted" });
    },
    [addMessageNew, inputRequiredFields, inputRequiredValues]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    addMessageNew(input);
  };

  const currentOptions =
    flowMode && flowIndex >= 0 && flowIndex < flowSteps.length
      ? flowSteps[flowIndex].options
      : null;

  /* ── Design tokens (same color schema as original) ── */
  const panelBg = isLight ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_30%_6%)]";
  const cardBg = isLight ? "bg-white" : "bg-[hsl(200_25%_10%)]";
  const sidebarBg = isLight ? "bg-[hsl(200_18%_94%)]" : "bg-[hsl(200_28%_8%)]";
  const border = isLight ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]";
  const textPrimary = isLight ? "text-[hsl(200_30%_15%)]" : "text-white";
  const textSecondary = isLight
    ? "text-[hsl(200_15%_40%)]"
    : "text-[hsl(200_15%_55%)]";
  const textMuted = isLight ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]";
  const inputBg = isLight ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]";
  const inputBorder = isLight
    ? "border-[hsl(200_15%_88%)]"
    : "border-[hsl(200_30%_18%)]";
  const accentColor = a.color;

  const metaChipBg = isLight
    ? "bg-[hsl(200_20%_90%)] text-[hsl(200_30%_30%)]"
    : "bg-[hsl(200_28%_14%)] text-[hsl(200_15%_65%)]";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`fixed inset-0 z-[100] flex flex-col ${panelBg}`}
      >
        {/* ── Top bar ── */}
        <div
          className={`flex items-center justify-between h-[54px] px-5 border-b ${border} ${cardBg} shrink-0`}
        >
          <button
            onClick={onClose}
            aria-label={tr("common.back", { defaultValue: "Back" })}
            className={`flex items-center gap-2 text-sm ${textSecondary} hover:opacity-70 transition-opacity`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">
              {tr("common.back", { defaultValue: "Back" })}
            </span>
          </button>

          {/* Center: agent identity */}
          <div className="flex items-center gap-2.5">
            <div
              className={`h-8 w-8 rounded-xl flex items-center justify-center ${a.solidBg} shrink-0`}
            >
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="flex flex-col leading-none">
              <span className={`text-sm font-semibold ${textPrimary}`}>
                {agent.name}
              </span>
              {agent.department && (
                <span className={`text-[11px] ${textMuted} mt-0.5`}>
                  {agent.department}
                </span>
              )}
            </div>
          </div>

          {/* Right: step indicator + close */}
          <div className="flex items-center gap-2">
            {flowMode && (
              <div
                className={`flex items-center gap-1.5 text-xs ${textMuted} px-2.5 py-1 rounded-full border ${border}`}
              >
                <Sparkles className="h-3 w-3" style={{ color: accentColor }} />
                {tr("common.step", { defaultValue: "Step" })} {flowIndex + 1}/
                {flowSteps.length}
              </div>
            )}
            <button
              onClick={onClose}
              aria-label={tr("common.close", { defaultValue: "Close" })}
              className={`h-8 w-8 rounded-lg flex items-center justify-center ${textSecondary} hover:opacity-70 transition-opacity`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ── Body: sidebar + chat ── */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sidebar – visible on md+ */}
          <aside
            className={`hidden md:flex flex-col w-[220px] lg:w-[260px] shrink-0 border-r ${border} ${sidebarBg} p-5 gap-5 overflow-y-auto`}
          >
            {/* Agent avatar + name */}
            <div className="flex flex-col items-center text-center gap-3 pt-2">
              <div
                className={`h-14 w-14 rounded-2xl flex items-center justify-center ${a.solidBg} shadow-md`}
              >
                <Bot className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className={`text-sm font-semibold ${textPrimary} leading-snug`}>
                  {agent.name}
                </p>
                {agent.department && (
                  <p className={`text-[11px] ${textMuted} mt-0.5`}>
                    {agent.department}
                  </p>
                )}
              </div>
              {/* Online indicator */}
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full bg-emerald-400"
                  aria-hidden="true"
                />
                <span className={`text-[11px] ${textMuted}`}>
                  {tr("ppl.chat.online", { defaultValue: "Online" })}
                </span>
              </div>
            </div>

            {/* Divider */}
            <div className={`h-px ${isLight ? "bg-[hsl(200_15%_88%)]" : "bg-[hsl(200_28%_13%)]"}`} />

            {/* About */}
            {enriched.about && (
              <div>
                <p className={`text-[10px] font-semibold uppercase tracking-widest ${textMuted} mb-1.5`}>
                  {tr("common.about", { defaultValue: "About" })}
                </p>
                <p className={`text-xs leading-relaxed ${textSecondary}`}>
                  {enriched.about}
                </p>
              </div>
            )}

            {/* Meta chips */}
            {(agent.runtime || agent.category) && (
              <div className="flex flex-wrap gap-1.5">
                {agent.runtime && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${metaChipBg}`}>
                    {agent.runtime}
                  </span>
                )}
                {agent.category && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${metaChipBg}`}>
                    {agent.category}
                  </span>
                )}
              </div>
            )}

            {/* Conversation count */}
            <div className="mt-auto">
              <div
                className={`flex items-center gap-2 text-xs ${textMuted} px-3 py-2 rounded-xl border ${border}`}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                <span>{messages.length} {tr("ppl.chat.messages", { defaultValue: "messages" })}</span>
              </div>
            </div>
          </aside>

          {/* ── Main chat column ── */}
          <div className="flex flex-col flex-1 min-w-0 min-h-0">
            {/* Messages scroll area */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
                <AnimatePresence>
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {/* Bot avatar */}
                      {msg.role === "assistant" && (
                        <div
                          className={`h-8 w-8 rounded-xl flex-shrink-0 flex items-center justify-center mt-1 ${a.solidBg} shadow-sm`}
                        >
                          <Bot className="h-4 w-4 text-white" />
                        </div>
                      )}

                      {/* Bubble */}
                      <div
                        className={`max-w-[80%] text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "rounded-2xl rounded-tr-sm text-white px-4 py-3 shadow-sm"
                            : textPrimary
                        }`}
                        style={msg.role === "user" ? { background: accentColor } : undefined}
                      >
                        {msg.id === streamingMsgId ? (
                          // Plain-text render during streaming avoids re-running the full
                          // markdown parser (JSON detection, regex splits) on every chunk.
                          // RenderMarkdown takes over once the stream ends.
                          <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                            {msg.content}
                            <StreamingDots accentColor={accentColor} />
                          </span>
                        ) : (
                          <RenderMarkdown
                            text={msg.content}
                            isUserMessage={msg.role === "user"}
                          />
                        )}
                      </div>

                      {/* User avatar */}
                      {msg.role === "user" && (
                        <div
                          className={`h-8 w-8 rounded-xl flex-shrink-0 flex items-center justify-center mt-1 shadow-sm ${
                            isLight
                              ? "bg-[hsl(200_15%_88%)]"
                              : "bg-[hsl(200_25%_18%)]"
                          }`}
                        >
                          <User className="h-4 w-4" style={{ color: accentColor }} />
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                {/* Typing indicator — only for non-streaming requests (e.g. GraphQL).
                    Streaming uses the inline StreamingDots cursor inside the assistant bubble. */}
                {isTyping && !streamingMsgId && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-3 justify-start"
                  >
                    <div
                      className={`h-8 w-8 rounded-xl flex-shrink-0 flex items-center justify-center ${a.solidBg} shadow-sm`}
                    >
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                    <div
                      className={`rounded-2xl rounded-tl-sm px-4 py-3 ${cardBg} border ${border} shadow-sm`}
                    >
                      <div className="flex items-center gap-1.5">
                        {[0, 1, 2].map((i) => (
                          <motion.div
                            key={i}
                            animate={{ y: [0, -4, 0] }}
                            transition={{
                              duration: 0.7,
                              repeat: Infinity,
                              delay: i * 0.15,
                            }}
                            className="h-2 w-2 rounded-full"
                            style={{ background: accentColor }}
                          />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ── input_required form ─────────────────────────────────────────────────
                     Rendered when the SSE stream emits an input_required event.
                     Values are collected here and sent as JSON in the next user_prompt
                     so the backend receives structured data without a separate API call.
                     The user bubble shows "Details submitted" rather than the raw JSON. */}
                {inputRequiredFields && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`ml-11 rounded-xl px-3 py-2.5 max-w-sm ${cardBg} border ${border} shadow-sm`}
                  >
                    <p className={`text-[10px] font-semibold uppercase tracking-wider ${textMuted} mb-2`}>
                      {tr("ppl.chat.enterRequiredDetails", {
                        defaultValue: "Required details",
                      })}
                    </p>
                    <form onSubmit={handleInputRequiredSubmit} className="space-y-1.5">
                      {inputRequiredFields.map((field) => (
                        <div key={`ir-${field.name}`}>
                          <label
                            htmlFor={`ir-input-${field.name}`}
                            className={`block text-[10px] font-medium ${textSecondary} mb-0.5`}
                          >
                            {field.name}{field.required ? " *" : ""}
                          </label>
                          {field.description && (
                            <p className={`text-[10px] ${textMuted} mb-1 leading-snug`}>
                              {field.description}
                            </p>
                          )}
                          <div className="relative">
                            <input
                              id={`ir-input-${field.name}`}
                              type={visibleFields[`ir-${field.name}`] ? "text" : "password"}
                              value={inputRequiredValues[field.name] ?? ""}
                              onChange={(e) =>
                                handleInputRequiredChange(field.name, e.target.value)
                              }
                              placeholder={field.example || field.description || field.name}
                              className={`w-full h-8 px-2.5 pr-8 rounded-lg ${inputBg} border ${inputBorder} text-xs ${textPrimary} placeholder:${textMuted} focus:outline-none focus:ring-1 focus:ring-[hsl(187_100%_27%/0.3)] transition-all`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setVisibleFields((prev) => ({
                                  ...prev,
                                  [`ir-${field.name}`]: !prev[`ir-${field.name}`],
                                }))
                              }
                              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded ${textMuted} hover:opacity-70`}
                              aria-label={
                                visibleFields[`ir-${field.name}`] ? "Hide value" : "Show value"
                              }
                            >
                              {visibleFields[`ir-${field.name}`] ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-end pt-0.5">
                        <button
                          type="submit"
                          disabled={isTyping}
                          className="h-7 px-3 rounded-lg text-xs font-medium text-white transition-all hover:opacity-90 disabled:opacity-40"
                          style={{ background: accentColor }}
                        >
                          {tr("ppl.chat.sendDetails", { defaultValue: "Send details" })}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* ── Suggested questions bar ── */}
            {!inputRequiredFields &&
              !currentOptions &&
              !isTyping &&
              nextPrompts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`shrink-0 border-t ${border} px-4 py-2.5`}
                >
                  <div className="max-w-4xl mx-auto">
                    <p className={`text-[10px] font-semibold uppercase tracking-widest ${textMuted} mb-2`}>
                      {tr("ppl.chat.suggestedQuestions", {
                        defaultValue: "Suggested questions",
                      })}
                    </p>
                    {/* Horizontally scrollable chip row */}
                    <div className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
                      {nextPrompts.map((q) => (
                        <button
                          key={q}
                          onClick={() => addMessageNew(q)}
                          className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-all hover:opacity-80 ${border} ${cardBg} ${textSecondary}`}
                          style={{ borderColor: `${accentColor}44` }}
                        >
                          <ChevronRight
                            className="h-3 w-3 shrink-0"
                            style={{ color: accentColor }}
                          />
                          <span className="truncate max-w-[240px]">{q}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

            {/* ── Input area ── */}
            <div className={`shrink-0 border-t ${border} ${cardBg} px-4 py-3`}>
              <form
                onSubmit={handleSubmit}
                className="max-w-4xl mx-auto flex items-end gap-2"
              >
                {/* Multi-line textarea — Enter sends, Shift+Enter inserts newline */}
                <div
                  className={`flex-1 flex items-end rounded-2xl border ${inputBorder} ${inputBg} px-4 py-1 gap-2 focus-within:ring-2 ${a.focusRing} transition-all`}
                >
                  <textarea
                    ref={inputRef}
                    value={input}
                    rows={1}
                    onChange={(e) => setInput(e.target.value)}
                    onInput={(e) => {
                      const el = e.target;
                      el.style.height = "44px";
                      el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
                      el.style.overflowY = el.scrollHeight > 160 ? "auto" : "hidden";
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (input.trim() && !isTyping) addMessageNew(input);
                      }
                    }}
                    placeholder={
                      flowMode
                        ? tr("ppl.chat.typeAnswerOrClickOption", {
                            defaultValue: "Type your answer or click an option...",
                          })
                        : tr("ppl.chat.askAnything", {
                            defaultValue: "Ask {{name}} anything...",
                            name: agent.name,
                          })
                    }
                    className={`flex-1 min-h-[44px] max-h-[160px] py-2.5 bg-transparent text-sm ${textPrimary} placeholder:${textMuted} focus:outline-none resize-none leading-relaxed`}
                    style={{ overflowY: "hidden", scrollbarWidth: "thin" }}
                    disabled={isTyping}
                  />
                </div>

                {/* Send button */}
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  aria-label={tr("common.send", { defaultValue: "Send" })}
                  className={`h-11 w-11 rounded-full flex items-center justify-center text-white transition-all shrink-0 ${a.solidBg} ${a.solidHover} disabled:opacity-40`}
                >
                  {isTyping ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// Generated by GitHub Copilot
/** Try to parse a string as JSON; returns the parsed object or null. */
function tryParseJson(text) {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (
    (!trimmed.startsWith("{") || !trimmed.endsWith("}")) &&
    (!trimmed.startsWith("[") || !trimmed.endsWith("]"))
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed);
    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch (_e) {
    return null;
  }
}

// Generated by GitHub Copilot
/**
 * Renders a JSON object/array as a formatted key-value display.
 * Keys are displayed in bold black text with values underneath.
 */
function JsonResponseRenderer({ data, depth = 0, isUserMessage = false }) {
  const labelColor = isUserMessage ? "text-white" : "text-black";
  const valueColor = isUserMessage ? "text-white/80" : "text-gray-600";
  const mutedColor = isUserMessage ? "text-white/50" : "text-gray-400";
  const bulletColor = isUserMessage ? "text-white/60" : "text-gray-400";
  const borderColor = isUserMessage ? "border-white/30" : "border-gray-200";

  if (data === null || data === undefined) {
    return <span className={`${mutedColor} italic`}>N/A</span>;
  }

  if (typeof data !== "object") {
    return <span className={`${valueColor} break-words`}>{String(data)}</span>;
  }

  if (Array.isArray(data)) {
    return (
      <div
        className={`overflow-hidden ${depth > 0 ? `pl-3 border-l-2 ${borderColor} ml-1` : ""}`}
      >
        {data.map((item, i) => (
          <div key={i} className="mb-2 min-w-0">
            {typeof item === "object" && item !== null ? (
              <JsonResponseRenderer
                data={item}
                depth={depth + 1}
                isUserMessage={isUserMessage}
              />
            ) : (
              <div className="flex gap-1.5 items-start min-w-0">
                <span className={`${bulletColor} mt-0.5 flex-shrink-0`}>•</span>
                <span className={`${valueColor} text-sm break-words min-w-0`}>
                  {String(item)}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  const entries = Object.entries(data);
  return (
    <div
      className={`overflow-hidden ${
        depth > 0 ? `pl-3 border-l-2 ${borderColor} ml-1` : "space-y-2"
      }`}
    >
      {entries.map(([key, value]) => {
        const label = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
        const isSimple = typeof value !== "object" || value === null;

        return (
          <div key={key} className={`min-w-0 ${depth === 0 ? "mb-2.5" : "mb-1.5"}`}>
            <div className={`text-sm font-medium ${labelColor} break-words`}>
              {label}
            </div>
            {isSimple ? (
              <div
                className={`text-sm ${valueColor} mt-0.5 pl-0.5 break-words`}
                style={{ overflowWrap: "anywhere" }}
              >
                {value === null || value === undefined ? (
                  <span className={`italic ${mutedColor}`}>N/A</span>
                ) : typeof value === "boolean" ? (
                  <span
                    className={
                      value
                        ? isUserMessage
                          ? "text-green-200"
                          : "text-green-600"
                        : isUserMessage
                        ? "text-red-200"
                        : "text-red-500"
                    }
                  >
                    {String(value)}
                  </span>
                ) : (
                  String(value)
                )}
              </div>
            ) : (
              <div className="mt-1 min-w-0">
                <JsonResponseRenderer
                  data={value}
                  depth={depth + 1}
                  isUserMessage={isUserMessage}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Markdown renderer ── */

// Generated by GitHub Copilot
/**
 * Splits markdown text into alternating text and fenced code blocks.
 * @param {string} text
 * @returns {Array<{type:'text'|'code', content?: string, lang?: string, code?: string}>}
 */
function parseMarkdownBlocks(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n").replace(/\\n/g, "\n");
  const blocks = [];
  const codeBlockRe = /```(\w*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;
  while ((match = codeBlockRe.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: "text", content: normalized.slice(lastIndex, match.index) });
    }
    blocks.push({ type: "code", lang: match[1] || "", code: match[2] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < normalized.length) {
    blocks.push({ type: "text", content: normalized.slice(lastIndex) });
  }
  return blocks.length > 0 ? blocks : [{ type: "text", content: normalized }];
}

// Generated by GitHub Copilot
/**
 * Renders a fenced code block with a language label and copy button.
 * Uses a fixed dark theme that looks good on both light and dark page backgrounds.
 * @param {{ lang: string, code: string }} props
 */
function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code.trimEnd()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayLang = lang || "code";

  return (
    <div
      className="rounded-xl overflow-hidden my-2"
      style={{ border: "1px solid hsl(220 15% 22%)", background: "hsl(220 25% 9%)" }}
    >
      {/* Language label + copy button */}
      <div
        className="flex items-center justify-between px-4 py-1.5"
        style={{ background: "hsl(220 22% 12%)", borderBottom: "1px solid hsl(220 15% 18%)" }}
      >
        <span className="text-[11px] font-mono font-medium" style={{ color: "hsl(200 25% 55%)" }}>
          {displayLang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : "Copy code"}
          className="flex items-center gap-1 text-[11px] transition-opacity hover:opacity-80"
          style={{ color: "hsl(200 25% 55%)" }}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "Copied!" : "Copy"}</span>
        </button>
      </div>
      {/* Code content */}
      <pre
        className="px-4 py-3 text-[12px] leading-relaxed overflow-x-auto font-mono"
        style={{ color: "hsl(200 70% 78%)" }}
      >
        <code>{code.trimEnd()}</code>
      </pre>
    </div>
  );
}

// Generated by GitHub Copilot
/**
 * Linkifies URLs within plain text.
 * Security: uses rel="noreferrer" on all external links.
 */
function renderLinkifiedText(text, keyPrefix) {
  const s = String(text ?? "");
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = s.split(urlRegex);

  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      let url = part;
      let trailing = "";
      while (url && /[),.;:!?]+$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }
      if (!url) return part;
      return (
        <React.Fragment key={`${keyPrefix}-url-${idx}`}>
          <a href={url} target="_blank" rel="noreferrer" className="underline hover:opacity-80 break-all">
            {url}
          </a>
          {trailing}
        </React.Fragment>
      );
    }
    return part;
  });
}

// Generated by GitHub Copilot
/**
 * Tokenizes a line of inline text into bold, italic, inline-code, and plain
 * segments and renders them as React nodes. URLs in plain text are linkified.
 *
 * @param {string} text
 * @param {string} keyPrefix
 * @param {boolean} isUserMessage
 */
function renderInlineMd(text, keyPrefix, isUserMessage = false) {
  const tokens = [];
  let remaining = String(text ?? "");
  let guard = 0;

  while (remaining.length > 0) {
    if (guard++ > 2000) break;

    // Inline code: `...`
    if (remaining.startsWith("`")) {
      const end = remaining.indexOf("`", 1);
      if (end !== -1) {
        tokens.push({ type: "code", content: remaining.slice(1, end) });
        remaining = remaining.slice(end + 1);
        continue;
      }
    }

    // Bold: **...**
    if (remaining.startsWith("**")) {
      const end = remaining.indexOf("**", 2);
      if (end !== -1) {
        tokens.push({ type: "bold", content: remaining.slice(2, end) });
        remaining = remaining.slice(end + 2);
        continue;
      }
    }

    // Italic: *...* (not **)
    if (remaining.startsWith("*") && !remaining.startsWith("**")) {
      const end = remaining.indexOf("*", 1);
      if (end !== -1 && remaining[end + 1] !== "*") {
        tokens.push({ type: "italic", content: remaining.slice(1, end) });
        remaining = remaining.slice(end + 1);
        continue;
      }
    }

    // Consume plain text up to the next special char
    const next = /[*`]|https?:\/\//.exec(remaining);
    if (next && next.index > 0) {
      tokens.push({ type: "plain", content: remaining.slice(0, next.index) });
      remaining = remaining.slice(next.index);
    } else if (next && next.index === 0) {
      // Special char at position 0 that didn't match above — emit as plain
      tokens.push({ type: "plain", content: remaining[0] });
      remaining = remaining.slice(1);
    } else {
      tokens.push({ type: "plain", content: remaining });
      remaining = "";
    }
  }

  const inlineCodeStyle = isUserMessage
    ? { background: "rgba(255,255,255,0.2)", color: "white" }
    : { background: "hsl(220 15% 20%)", color: "hsl(200 70% 75%)" };

  return tokens.map((token, i) => {
    const k = `${keyPrefix}-tk${i}`;
    switch (token.type) {
      case "code":
        return (
          <code key={k} className="px-1.5 py-0.5 rounded text-[11px] font-mono" style={inlineCodeStyle}>
            {token.content}
          </code>
        );
      case "bold":
        return <strong key={k}>{renderLinkifiedText(token.content, k)}</strong>;
      case "italic":
        return <em key={k}>{renderLinkifiedText(token.content, k)}</em>;
      default:
        return <React.Fragment key={k}>{renderLinkifiedText(token.content, k)}</React.Fragment>;
    }
  });
}

// Generated by GitHub Copilot
/**
 * Full markdown renderer. Handles fenced code blocks (with copy button),
 * headings (#/##/###), ordered + bullet lists, images, inline code,
 * bold, italic, and linkified URLs.
 *
 * @param {{ text: string, isUserMessage?: boolean }} props
 */
function RenderMarkdown({ text, isUserMessage = false }) {
  const jsonData = tryParseJson(text);
  if (jsonData) {
    return <JsonResponseRenderer data={jsonData} isUserMessage={isUserMessage} />;
  }

  const blocks = parseMarkdownBlocks(text);

  return (
    <div className="space-y-2">
      {blocks.map((block, blockIdx) => {
        if (block.type === "code") {
          return <CodeBlock key={blockIdx} lang={block.lang} code={block.code} />;
        }

        const lines = block.content.split("\n");
        return (
          <div key={blockIdx} className="space-y-1">
            {lines.map((line, i) => {
              if (!line.trim()) return <div key={i} className="h-2" />;

              // Markdown image
              const imageMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
              if (imageMatch) {
                return (
                  <div key={i} className="my-2">
                    <img src={imageMatch[2]} alt={imageMatch[1] || "image"} className="max-w-full h-auto rounded-lg" />
                  </div>
                );
              }

              // Headings
              const h1Match = line.match(/^#\s+(.*)/);
              const h2Match = line.match(/^##\s+(.*)/);
              const h3Match = line.match(/^###\s+(.*)/);
              if (h3Match) return <div key={i} className="text-sm font-medium mt-1">{renderInlineMd(h3Match[1], `${blockIdx}-${i}`, isUserMessage)}</div>;
              if (h2Match) return <div key={i} className="text-sm font-semibold mt-1.5">{renderInlineMd(h2Match[1], `${blockIdx}-${i}`, isUserMessage)}</div>;
              if (h1Match) return <div key={i} className="text-base font-bold mt-2 mb-0.5">{renderInlineMd(h1Match[1], `${blockIdx}-${i}`, isUserMessage)}</div>;

              // Ordered list item: 1. ...
              const orderedMatch = line.match(/^(\d+)\.\s+(.*)/);
              if (orderedMatch) {
                return (
                  <div key={i} className="pl-1 flex gap-2 items-start">
                    <span className="opacity-50 shrink-0 text-xs mt-0.5 tabular-nums">{orderedMatch[1]}.</span>
                    <span>{renderInlineMd(orderedMatch[2], `${blockIdx}-${i}`, isUserMessage)}</span>
                  </div>
                );
              }

              // Bullet list item: - / • / *
              const bulletMatch = line.match(/^[-•*]\s+(.*)/);
              if (bulletMatch) {
                return (
                  <div key={i} className="pl-3 flex gap-1.5 items-start">
                    <span className="opacity-50 shrink-0">•</span>
                    <span>{renderInlineMd(bulletMatch[1], `${blockIdx}-${i}`, isUserMessage)}</span>
                  </div>
                );
              }

              return <div key={i}>{renderInlineMd(line, `${blockIdx}-${i}`, isUserMessage)}</div>;
            })}
          </div>
        );
      })}
    </div>
  );
}
