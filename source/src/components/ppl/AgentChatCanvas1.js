import React from "react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  X, Send, Bot, User, ChevronRight, Loader2,
  ArrowLeft, Eye, EyeOff, MessageSquare, Copy, Check,
  Plus, MoreVertical, Pencil, Trash2, Paperclip, AlertTriangle,
} from "lucide-react";
import { enrichAgent } from "@/data/accenturePplAgents";
import { apiFetch } from "@/helpers/apiFetch";
import { useSelector } from "react-redux";
import { accent, usePPLTheme } from "./PPLThemeContext";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

/* ── Types ── */
/**
 * @typedef {'user'|'assistant'|'system'} ChatRole
 * @typedef {{ id: string, role: ChatRole, content: string, timestamp: Date, typing?: boolean }} ChatMessage
 */

/* ── Helpers ── */
const uid = () => Math.random().toString(36).slice(2, 10);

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

/**
 * Collapses long user messages beyond COLLAPSE_THRESHOLD characters.
 * A "Show more" / "Show less" button sits at the bottom-right of the bubble.
 * 1000 chars ≈ 150–200 words — enough context without dominating the scroll.
 */
const COLLAPSE_THRESHOLD = 1000;

/**
 * Maximum number of chat sessions a user may have per agent. Enforced client-side
 * only (the backend pagination predates this cap). New-session creation is gated
 * on this; the auto-create recovery paths (init with zero sessions, deleting the
 * last session) intentionally bypass it so a user is never left without a session.
 */
const MAX_SESSIONS = 20;

/**
 * Maps lowercase file extensions to the canonical MIME type accepted by the backend.
 * Used for extension-based validation and to derive a correct MIME for /presign when
 * the browser reports an empty or generic type (common for code files).
 */
const EXT_TO_MIME = {
  // Images
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  // Documents
  pdf: "application/pdf",
  zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  csv: "text/csv",
  md: "text/markdown",
  markdown: "text/markdown",
  json: "application/json",
  // Web
  html: "text/html",
  htm: "text/html",
  css: "text/css",
  // Data / config
  yaml: "application/x-yaml",
  yml: "application/x-yaml",
  xml: "application/xml",
  sql: "text/x-sql",
  // Programming languages
  py: "text/x-python",
  js: "text/javascript",
  ts: "text/typescript",
  java: "text/x-java-source",
  go: "text/x-go",
  c: "text/x-csrc",
  h: "text/x-c",
  cpp: "text/x-c++src",
  cc: "text/x-c++src",
  cxx: "text/x-c++src",
  rb: "text/x-ruby",
  sh: "text/x-shellscript",
  rs: "text/x-rust",
  kt: "text/x-kotlin",
  swift: "text/x-swift",
  php: "text/x-php",
  scala: "text/x-scala",
};

/**
 * Full set of MIME types the backend accepts. Includes variants that don't have a
 * dedicated extension in EXT_TO_MIME (e.g. text/yaml, application/javascript).
 * Used as a fallback when a file has no usable extension (e.g. pasted screenshots)
 * but the browser correctly reports a supported file.type.
 */
const BACKEND_MIME_SET = new Set([
  // Images
  "image/png", "image/jpeg", "image/gif", "image/webp",
  // Documents
  "application/pdf", "application/zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain", "text/csv", "text/markdown", "application/json",
  // Web
  "text/html", "text/css",
  // Data / config
  "text/yaml", "application/x-yaml", "application/xml", "text/xml", "text/x-sql",
  // Programming languages
  "text/x-python", "application/x-python-code",
  "text/javascript", "application/javascript",
  "text/typescript",
  "text/x-java-source",
  "text/x-go",
  "text/x-c", "text/x-csrc", "text/x-c++src",
  "text/x-ruby",
  "text/x-shellscript", "application/x-sh", "text/x-sh",
  "text/x-rust",
  "text/x-kotlin",
  "text/x-swift",
  "text/x-php",
  "text/x-scala",
]);

/** Groups used by the "Supported formats" paperclip tooltip. */
const SUPPORTED_FORMAT_GROUPS = [
  { label: "Images",     items: ["PNG", "JPG", "GIF", "WEBP"] },
  { label: "Documents",  items: ["PDF", "TXT", "CSV", "MD", "ZIP", "DOCX", "XLSX"] },
  { label: "Code",       items: ["PY", "JS", "TS", "JAVA", "GO", "C", "C++", "RB", "SH", "RS", "KT", "SWIFT", "PHP", "SCALA"] },
  { label: "Data & Web", items: ["JSON", "YAML", "XML", "SQL", "HTML", "CSS"] },
];

/** Accept string for the hidden <input type="file"> — built from the extension map. */
const ACCEPT_ATTR = Object.keys(EXT_TO_MIME).map((ext) => `.${ext}`).join(",");

function CollapsibleUserMessage({ content }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = content.length > COLLAPSE_THRESHOLD;

  return (
    <div>
      <RenderMarkdown
        text={isLong && !expanded ? content.slice(0, COLLAPSE_THRESHOLD) + "\u2026" : content}
        isUserMessage
      />
      {isLong && (
        <div className="flex justify-end mt-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[11px] font-semibold text-white/70 hover:text-white transition-colors underline underline-offset-2"
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        </div>
      )}
    </div>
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
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const [nextPrompts, setNextPrompts] = useState([]);
  const [visibleFields, setVisibleFields] = useState({});
  // State for the SSE input_required event — fields array surfaced as an inline form.
  const [inputRequiredFields, setInputRequiredFields] = useState(null);
  const [inputRequiredValues, setInputRequiredValues] = useState({});
  // Tracks the ID of the assistant message currently being streamed; null when idle
  const [streamingMsgId, setStreamingMsgId] = useState(null);
  const streamingMsgIdRef = useRef(null); // ref mirror — readable inside memoized callbacks without stale closures
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  // ── Session management ──────────────────────────────────────────────────────
  const [sessions, setSessions] = useState([]); // [{ id: <uuid>, name: string, dbId: number }]
  const [activeSessionId, setActiveSessionId] = useState(null);
  const activeSessionIdRef = useRef(null); // ref mirror for use inside async callbacks
  const [sessionMenuOpenId, setSessionMenuOpenId] = useState(null);
  const [renamingSessionId, setRenamingSessionId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  // Session list pagination
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsHasMore, setSessionsHasMore] = useState(false);
  const sessionsCursorRef = useRef(null); // before_id cursor (integer) for fetchsessions
  const sessionsListEndRef = useRef(null); // bottom sentinel for sessions infinite scroll
  // Message pagination (load older messages on scroll-to-top)
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesHasMore, setMessagesHasMore] = useState(false);
  const messagesCursorRef = useRef(null); // before_id cursor for fetchchathistory
  const messagesTopRef = useRef(null); // top sentinel for messages infinite scroll
  const messagesScrollRef = useRef(null); // ref to the messages scroll container
  // Track whether the active session is newly created and needs a name generated
  const isNewSessionRef = useRef(false);
  // True while a new session is being created — clears the chat and disables the + button
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  // ── File attachment state ────────────────────────────────────────────────────
  // Each entry: { uid, name, status: 'uploading'|'ready'|'error', attachmentId: string|null }
  const [attachments, setAttachments] = useState([]);
  const fileInputRef = useRef(null);
  const [showUploadDisclaimer, setShowUploadDisclaimer] = useState(false);
  const disclaimerTimerRef = useRef(null);
  const [showAttachTooltip, setShowAttachTooltip] = useState(false);
  const [fileErrorMsg, setFileErrorMsg] = useState(null);
  const fileErrorTimerRef = useRef(null);

  const baseUrl = `${process.env.APP_URL}${process.env.RUN_AGENT_ENDPOINT}`;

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

  // ── API helpers ──────────────────────────────────────────────────────────────

  /**
   * Fetches a page of sessions for the current user+asset from the backend.
   * Pass beforeId=null for the first page, or the cursor value for subsequent pages.
   * @param {number|null} beforeId
   * @returns {Promise<Array>} mapped session objects
   */
  const loadSessions = useCallback(async (beforeId = null) => {
    if (!enterpriseId || !agent?.asset_id) return [];
    setSessionsLoading(true);
    try {
      const params = new URLSearchParams();
      if (beforeId != null) params.set("before_id", String(beforeId));
      const qs = params.toString() ? `?${params}` : "";
      const url = `${baseUrl}/fetchsessions/${encodeURIComponent(enterpriseId)}/${encodeURIComponent(agent.asset_id)}${qs}`;
      const res = await apiFetch(url, { method: "GET" });
      if (!res.ok) return [];
      const data = await res.json();
      if (data?.status_code != null) return []; // error envelope
      const list = Array.isArray(data?.sessions) ? data.sessions : [];
      const hasMore = Boolean(data?.has_more);
      const mapped = list.map((s) => ({
        id: s.session_id,
        name: s.session_name || s.agent_name || tr("ppl.chat.untitledChat", { defaultValue: "Untitled Chat" }),
        dbId: s.id,
      }));
      if (beforeId != null) {
        setSessions((prev) => [...prev, ...mapped]);
      } else {
        setSessions(mapped);
      }
      setSessionsHasMore(hasMore);
      if (mapped.length > 0) {
        sessionsCursorRef.current = mapped[mapped.length - 1].dbId;
      }
      return mapped;
    } finally {
      setSessionsLoading(false);
    }
  }, [agent?.asset_id, enterpriseId, baseUrl]);

  /**
   * Fetches chat messages for a session. Pass beforeId=null for the latest 20.
   * When prepend=true the older messages are prepended to the existing list.
   * @param {string} sessionId
   * @param {number|null} beforeId
   * @param {boolean} prepend
   */
  const loadChatHistory = useCallback(async (sessionId, beforeId = null, prepend = false) => {
    if (!sessionId) return;
    if (!prepend) setMessagesLoading(true);
    try {
      const params = new URLSearchParams();
      if (beforeId != null) params.set("before_id", String(beforeId));
      const qs = params.toString() ? `?${params}` : "";
      const url = `${baseUrl}/fetchchathistory/${encodeURIComponent(sessionId)}${qs}`;
      const res = await apiFetch(url, { method: "GET" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.status_code != null) return; // error envelope
      const rawMessages = Array.isArray(data?.messages) ? data.messages : [];
      const hasMore = Boolean(data?.has_more);
      const mapped = rawMessages.map((m) => ({
        id: String(m.id ?? uid()),
        role: m.role,
        content: m.content,
        timestamp: m.created_at ? new Date(m.created_at) : new Date(),
        attachments: Array.isArray(m.attachments) ? m.attachments : [],
      }));
      if (prepend) {
        // Preserve scroll position when prepending older messages
        const container = messagesScrollRef.current;
        const prevHeight = container ? container.scrollHeight : 0;
        setMessages((prev) => [...mapped, ...prev]);
        requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = container.scrollHeight - prevHeight;
          }
        });
      } else {
        setMessages(mapped);
      }
      setMessagesHasMore(hasMore);
      if (mapped.length > 0) {
        messagesCursorRef.current = mapped[0].id; // oldest id in this page (first after reverse)
      }
      if (!prepend && rawMessages.length > 0) {
        const lastMeta = rawMessages[rawMessages.length - 1]?.metadata;
        if (lastMeta?.next_prompt) setNextPrompts(lastMeta.next_prompt);
      }
    } finally {
      if (!prepend) setMessagesLoading(false);
    }
  }, [baseUrl]);

  /**
   * Calls createSessionId API, adds the new session to state, sets it active,
   * and populates the welcome message + suggested questions.
   * @returns {Promise<string|null>} new session ID, or null on failure
   */
  const createNewSession = useCallback(async () => {
    if (!enterpriseId || !agent?.asset_id) return null;
    // Show both skeletons while the API responds (covers the first-time-user init path
    // where loadSessions returns empty and this is the first thing the user sees)
    setSessionsLoading(true);
    setMessagesLoading(true);
    try {
      const params = new URLSearchParams({
        asset_id: String(agent.asset_id),
        username: String(enterpriseId),
        asset_name: String(agent?.name ?? ""),
      });
      const url = `${baseUrl}/createSessionId?${params}`;
      const res = await apiFetch(url, { method: "POST" });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.status_code != null) return null;
      const newSessionId = data?.session_id;
      if (!newSessionId) return null;
      const newSession = { id: newSessionId, name: tr("ppl.chat.untitledChat", { defaultValue: "Untitled Chat" }), dbId: null };
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSessionId);
      activeSessionIdRef.current = newSessionId;
      isNewSessionRef.current = true;
      // Populate welcome message and suggested questions from API response
      const welcomeContent = data?.welcome_message
        || `👋 Hi! I'm **${agent.name}** — your AI assistant for ${agent.department}.\n\n${enriched.about}\n\nHow can I help you today?`;
      const welcomeMsg = { id: uid(), role: "assistant", content: welcomeContent, timestamp: new Date() };
      setMessages([welcomeMsg]);
      setNextPrompts(Array.isArray(data?.suggested_questions) ? data.suggested_questions : []);
      messagesCursorRef.current = null;
      setMessagesHasMore(false);
      setInput("");
      setIsTyping(false);
      return newSessionId;
    } finally {
      setSessionsLoading(false);
      setMessagesLoading(false);
    }
  }, [agent, enriched.about, enterpriseId, baseUrl]);

  /**
   * Fire-and-forget: generate a name for the session based on the first user prompt.
   * Updates the session name in state once the API responds.
   * @param {string} sessionId
   * @param {string} firstPrompt
   */
  const generateSessionNameInBackground = useCallback(async (sessionId, firstPrompt) => {
    try {
      const params = new URLSearchParams({
        session_id: sessionId,
        user_prompt: firstPrompt,
      });
      const url = `${baseUrl}/generateSessionName?${params}`;
      const res = await apiFetch(url, { method: "POST" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.status_code != null) return;
      const generatedName = data?.session_name;
      if (generatedName) {
        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, name: generatedName } : s))
        );
      }
    } catch {
      // name generation is best-effort; ignore errors
    }
  }, [baseUrl]);

  /**
   * On mount: fetch existing sessions for this user+asset.
   * If sessions exist, select the latest one and load its messages.
   * If no sessions exist, create a new one automatically.
   */
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const mapped = await loadSessions(null);
      if (cancelled) return;
      if (mapped && mapped.length > 0) {
        // Select the latest session (first in the list — API returns DESC)
        const latest = mapped[0];
        setActiveSessionId(latest.id);
        activeSessionIdRef.current = latest.id;
        isNewSessionRef.current = false;
        await loadChatHistory(latest.id, null, false);
      } else {
        // No sessions yet — create one
        await createNewSession();
      }
    }
    init();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent?.asset_id, enterpriseId]);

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
    async (content, { maskedContent, attachmentIds = [], attachmentMeta = [] } = {}) => {
      if (!content.trim()) return;

      const currentSessionId = activeSessionIdRef.current;

      const userMsg = {
        id: uid(),
        role: "user",
        content: maskedContent || content,
        timestamp: new Date(),
        attachments: attachmentMeta,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);
      // Dismiss any pending input_required form so it disappears when the next call starts
      setInputRequiredFields(null);
      setInputRequiredValues({});

      // If this is the first message of a newly created session, generate a name
      if (isNewSessionRef.current) {
        isNewSessionRef.current = false;
        generateSessionNameInBackground(currentSessionId, content);
      }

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
              session_id: currentSessionId,
              asset_id: agent.asset_id,
              user_prompt: content,
              username: enterpriseId,
              attachment_ids: attachmentIds,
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
                    renderedContent || "Agent time-out",
                }
              : msg
          )
        );
        setIsTyping(false);
      }
      // Success cleanup is handled by drainQueue once networkDone && charQueue is empty
    },
    [agent, enterpriseId, generateSessionNameInBackground]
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

  /**
   * Handles file selection: calls /presign → uploads to S3 → calls /uploadcomplete.
   * Each file gets a local uid for chip tracking; attachmentId is populated on success.
   */
  const handleFileSelect = useCallback(
    async (e) => {
      const files = Array.from(e.target.files || []);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (!files.length) return;

      const MAX_SIZE = 25 * 1024 * 1024;

      const showFileError = (msg) => {
        setFileErrorMsg(msg);
        clearTimeout(fileErrorTimerRef.current);
        fileErrorTimerRef.current = setTimeout(() => setFileErrorMsg(null), 30000);
      };

      // Validation strategy:
      //   1. Prefer the file extension — browsers report empty/generic MIMEs for many code files.
      //   2. If the extension is missing or unknown, fall back to the browser-reported file.type
      //      when that MIME is in the backend's supported set (handles pasted screenshots and
      //      extension-less files like Dockerfile that the OS correctly labels).
      const getExt = (name) => name.slice(name.lastIndexOf(".") + 1).toLowerCase();

      for (const file of files) {
        const ext = getExt(file.name);
        let effectiveMime = EXT_TO_MIME[ext];
        if (!effectiveMime) {
          if (file.type && BACKEND_MIME_SET.has(file.type)) {
            // No known extension but the browser reported a supported MIME — accept it.
            effectiveMime = file.type;
          } else {
            showFileError(`"${file.name}" has an unsupported file type. Supported formats include images, PDF, ZIP, common code files (.py, .js, .ts, .go, …) and data files (.json, .yaml, .xml, …).`);
            continue;
          }
        }
        if (file.size <= 0) {
          showFileError(`"${file.name}" is empty and cannot be uploaded.`);
          continue;
        }
        if (file.size > MAX_SIZE) {
          showFileError(`"${file.name}" exceeds the 25 MB size limit.`);
          continue;
        }

        // Snapshot current attachments to check for duplicates (setAttachments is async)
        const currentAttachments = attachments;
        if (currentAttachments.some((a) => a.name === file.name && a.status !== "error")) {
          showFileError(`"${file.name}" is already attached. Remove the existing file before uploading a new version.`);
          continue;
        }

        const localId = uid();
        setAttachments((prev) => [
          ...prev,
          { uid: localId, name: file.name, status: "uploading", attachmentId: null },
        ]);

        try {
          const sessionId = activeSessionIdRef.current;

          // Step 1: Get presigned URL
          const presignRes = await apiFetch(`${baseUrl}/presign`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sessionId,
              user_name: enterpriseId,
              filename: file.name,
              mime_type: effectiveMime,
              file_size: file.size,
              metadata: null,
            }),
          });
          if (!presignRes.ok) throw new Error("Presign request failed");
          const presignData = await presignRes.json();
          if (presignData?.status_code != null) throw new Error(presignData.status_message || "Presign error");
          const { attachment_id, upload_url, required_headers } = presignData;

          // Step 2: Upload directly to S3 (Content-Length is set automatically by the browser)
          const s3Headers = {};
          for (const [k, v] of Object.entries(required_headers)) {
            if (k.toLowerCase() !== "content-length") s3Headers[k] = v;
          }
          const s3Res = await fetch(upload_url, { method: "PUT", headers: s3Headers, body: file });
          if (!s3Res.ok) throw new Error("S3 upload failed");

          // Step 3: Signal upload complete
          const completeRes = await apiFetch(
            `${baseUrl}/uploadcomplete/${encodeURIComponent(attachment_id)}`,
            { method: "POST" }
          );
          if (!completeRes.ok) throw new Error("Upload complete request failed");
          const completeData = await completeRes.json();
          if (completeData?.status_code != null) throw new Error(completeData.status_message || "Upload complete error");

          setAttachments((prev) =>
            prev.map((a) =>
              a.uid === localId ? { ...a, status: "ready", attachmentId: attachment_id } : a
            )
          );
        } catch {
          setAttachments((prev) =>
            prev.map((a) => (a.uid === localId ? { ...a, status: "error" } : a))
          );
        }
      }
    },
    [baseUrl, enterpriseId, attachments]
  );

  /**
   * Removes an attachment chip. If the attachment was successfully uploaded
   * (status === 'ready'), also calls the delete API to clean up S3 + DB.
   * Removal from local state is optimistic — the API call is fire-and-forget.
   */
  const handleRemoveAttachment = useCallback(
    (att) => {
      // Always remove from UI immediately
      setAttachments((prev) => prev.filter((a) => a.uid !== att.uid));
      // Only call the API for successfully uploaded attachments
      if (att.status === "ready" && att.attachmentId) {
        apiFetch(
          `${baseUrl}/deleteattachment/${encodeURIComponent(att.attachmentId)}`,
          { method: "DELETE" }
        ).catch(() => {
          // best-effort; local state already cleared
        });
      }
    },
    [baseUrl]
  );

  const isUploading = attachments.some((a) => a.status === "uploading");

  // Show upload disclaimer when a file upload starts; auto-dismiss after 20s
  useEffect(() => {
    if (isUploading) {
      setShowUploadDisclaimer(true);
      clearTimeout(disclaimerTimerRef.current);
      disclaimerTimerRef.current = setTimeout(() => setShowUploadDisclaimer(false), 40000);
    }
    return () => {};
  }, [isUploading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isUploading) return;
    const readyAttachments = attachments.filter((a) => a.status === "ready");
    const readyIds = readyAttachments.map((a) => a.attachmentId);
    const readyMeta = readyAttachments.map((a) => ({ attachment_id: a.attachmentId, filename: a.name }));
    setAttachments([]);
    addMessageNew(input, { attachmentIds: readyIds, attachmentMeta: readyMeta });
  };

  // ── Session management callbacks ──────────────────────────────────────────────

  /** Create a new session via API and switch to it. */
  const handleNewSession = useCallback(async () => {
    if (isCreatingSession) return;
    if (sessions.length >= MAX_SESSIONS) return;
    setSessionMenuOpenId(null);
    // Immediately clear the chat view and show the skeleton while the API responds
    setMessages([]);
    setNextPrompts([]);
    setInput("");
    setIsTyping(false);
    setAttachments([]);
    setIsCreatingSession(true);
    try {
      await createNewSession();
    } finally {
      setIsCreatingSession(false);
    }
  }, [createNewSession, isCreatingSession, sessions.length]);

  /** Switch to a different session — load its chat history from the API. */
  const handleSessionSwitch = useCallback(
    async (sid) => {
      if (sid === activeSessionIdRef.current) return;
      setActiveSessionId(sid);
      activeSessionIdRef.current = sid;
      isNewSessionRef.current = false;
      setSessionMenuOpenId(null);
      setInput("");
      setIsTyping(false);
      setAttachments([]);
      setMessages([]);
      setNextPrompts([]);
      messagesCursorRef.current = null;
      setMessagesHasMore(false);
      await loadChatHistory(sid, null, false);
    },
    [loadChatHistory]
  );

  /** Begin inline rename for a session. */
  const handleStartRename = useCallback((e, session) => {
    e.stopPropagation();
    setSessionMenuOpenId(null);
    setRenamingSessionId(session.id);
    setRenameValue(session.name);
  }, []);

  /** Commit the rename — calls updateSessionName API, then updates local state. */
  const handleCommitRename = useCallback(async () => {
    const trimmed = renameValue.trim();
    const sid = renamingSessionId;
    setRenamingSessionId(null);
    setRenameValue("");
    if (!trimmed || !sid) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === sid ? { ...s, name: trimmed } : s))
    );
    try {
      const params = new URLSearchParams({ session_id: sid, session_name: trimmed });
      await apiFetch(`${baseUrl}/updateSessionName?${params}`, { method: "PUT" });
    } catch {
      // best-effort; local state already updated
    }
  }, [renameValue, renamingSessionId, baseUrl]);

  /** Delete a session — calls deleteSessionId API, switches to next available session. */
  const handleDeleteSession = useCallback(
    async (e, sid) => {
      e.stopPropagation();
      setSessionMenuOpenId(null);
      // Optimistically remove from list
      setSessions((prev) => {
        const remaining = prev.filter((s) => s.id !== sid);
        const wasActive = sid === activeSessionIdRef.current;
        if (wasActive) {
          if (remaining.length === 0) {
            // Will be handled after state update via createNewSession
          } else {
            const next = remaining[0];
            setActiveSessionId(next.id);
            activeSessionIdRef.current = next.id;
            isNewSessionRef.current = false;
            setMessages([]);
            setNextPrompts([]);
            messagesCursorRef.current = null;
            setMessagesHasMore(false);
            loadChatHistory(next.id, null, false);
            setInput("");
            setIsTyping(false);
          }
        }
        return remaining;
      });
      // If no sessions remain after deletion, create a fresh one
      setSessions((prev) => {
        if (prev.length === 0) {
          createNewSession();
        }
        return prev;
      });
      // Call delete API (fire-and-forget)
      try {
        const params = new URLSearchParams({ session_id: sid });
        await apiFetch(`${baseUrl}/deleteSessionId?${params}`, { method: "DELETE" });
      } catch {
        // best-effort
      }
    },
    [baseUrl, loadChatHistory, createNewSession]
  );

  // Close the session dropdown when clicking anywhere outside
  useEffect(() => {
    if (!sessionMenuOpenId) return;
    const handler = () => setSessionMenuOpenId(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [sessionMenuOpenId]);

  // ── Infinite scroll: sessions list ─────────────────────────────────────────
  // When the user scrolls to the bottom of the sessions list, load the next page.
  useEffect(() => {
    const sentinel = sessionsListEndRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && sessionsHasMore && !sessionsLoading) {
          loadSessions(sessionsCursorRef.current);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sessionsHasMore, sessionsLoading, loadSessions]);

  // ── Infinite scroll: messages (load older) ─────────────────────────────────
  // When the user scrolls to the top of the messages area, load older messages.
  useEffect(() => {
    const sentinel = messagesTopRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && messagesHasMore && !messagesLoading) {
          const sid = activeSessionIdRef.current;
          if (sid && messagesCursorRef.current != null) {
            loadChatHistory(sid, messagesCursorRef.current, true);
          }
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [messagesHasMore, messagesLoading, loadChatHistory]);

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

          {/* Right: close */}
          <div className="flex items-center gap-2">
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
            className={`hidden md:flex flex-col w-[220px] lg:w-[260px] shrink-0 border-r ${border} ${sidebarBg} overflow-hidden`}
          >
            {/* Agent info header */}
            <div className="p-4 shrink-0">
              <div className="flex flex-col items-center text-center gap-2 pt-1">
                <div
                  className={`h-12 w-12 rounded-2xl flex items-center justify-center ${a.solidBg} shadow-md`}
                >
                  <Bot className="h-6 w-6 text-white" />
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
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className={`text-[11px] ${textMuted}`}>
                    {tr("ppl.chat.online", { defaultValue: "Online" })}
                  </span>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className={`h-px mx-4 shrink-0 ${isLight ? "bg-[hsl(200_15%_88%)]" : "bg-[hsl(200_28%_13%)]"}`} />

            {/* Sessions panel */}
            <div className="flex flex-col flex-1 min-h-0 p-3 pt-3">
              {/* Sessions header + new session button */}
              <div className="flex items-center justify-between px-1 mb-2 shrink-0">
                <p className={`text-[10px] font-semibold uppercase tracking-widest ${textMuted}`}>
                  {tr("ppl.chat.sessions", { defaultValue: "Sessions" })}
                </p>
                <button
                  onClick={handleNewSession}
                  title={
                    sessions.length >= MAX_SESSIONS
                      ? tr("ppl.chat.sessionLimitReached", {
                          defaultValue: "Session limit reached ({{max}} max). Delete a session to start a new one.",
                          max: MAX_SESSIONS,
                        })
                      : tr("ppl.chat.newSession", { defaultValue: "New session" })
                  }
                  aria-label="New session"
                  disabled={
                    isCreatingSession ||
                    sessions.length >= MAX_SESSIONS ||
                    !messages.some((m) => m.role === "user")
                  }
                  className="h-6 w-6 flex items-center justify-center rounded-lg text-white transition-all hover:opacity-80 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ background: accentColor }}
                >
                  {isCreatingSession
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    : <Plus className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Session list */}
              <div className="flex-1 overflow-y-auto space-y-0.5 pr-0.5">
                {sessions.map((session) => {
                  const isActive = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      onClick={() => handleSessionSwitch(session.id)}
                      className={`group relative flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-all select-none ${
                        isActive
                          ? isLight
                            ? "bg-white shadow-sm"
                            : "bg-[hsl(200_25%_14%)]"
                          : isLight
                          ? "hover:bg-white/60"
                          : "hover:bg-[hsl(200_25%_12%)]"
                      }`}
                    >
                      <MessageSquare
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: isActive ? accentColor : undefined }}
                      />

                      {renamingSessionId === session.id ? (
                        <input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={handleCommitRename}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleCommitRename();
                            if (e.key === "Escape") {
                              setRenamingSessionId(null);
                              setRenameValue("");
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          autoFocus
                          className={`flex-1 min-w-0 text-xs bg-transparent border-b outline-none ${inputBorder} ${textPrimary}`}
                        />
                      ) : (
                        <span
                          title={session.name}
                          className={`flex-1 min-w-0 text-xs truncate ${
                            isActive ? textPrimary : textSecondary
                          }`}
                        >
                          {session.name}
                        </span>
                      )}

                      {/* 3-dot menu trigger */}
                      {renamingSessionId !== session.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSessionMenuOpenId(
                              sessionMenuOpenId === session.id ? null : session.id
                            );
                          }}
                          className={`flex-shrink-0 p-0.5 rounded transition-opacity ${textMuted} hover:opacity-70 opacity-0 group-hover:opacity-100 ${
                            isActive || sessionMenuOpenId === session.id ? "!opacity-100" : ""
                          }`}
                          aria-label="Session options"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {/* Dropdown menu */}
                      {sessionMenuOpenId === session.id && (
                        <div
                          className={`absolute right-0 top-full mt-1 z-20 min-w-[140px] rounded-xl shadow-lg py-1 border ${border} ${cardBg}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            className={`flex items-center gap-2 w-full px-3 py-2 text-xs ${textSecondary} hover:opacity-70 transition-opacity`}
                            onClick={(e) => handleStartRename(e, session)}
                          >
                            <Pencil className="h-3 w-3" />
                            {tr("common.rename", { defaultValue: "Rename" })}
                          </button>
                          <button
                            className="flex items-center gap-2 w-full px-3 py-2 text-xs text-red-500 hover:opacity-70 transition-opacity"
                            onClick={(e) => handleDeleteSession(e, session.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                            {tr("common.delete", { defaultValue: "Delete" })}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {/* Bottom sentinel — triggers loading more sessions on scroll */}
                <div ref={sessionsListEndRef} className="h-px" />
                {sessionsLoading && (
                  <div className="space-y-0.5 mt-0.5 animate-pulse">
                    {["65%", "80%"].map((w, i) => (
                      <div key={i} className="flex items-center gap-2 px-2.5 py-2 rounded-lg">
                        <div
                          className={`h-3.5 w-3.5 rounded shrink-0 ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}` }
                        />
                        <div
                          className={`h-2.5 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                          style={{ width: w }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* About section */}
            {enriched.about && (
              <>
                <div className={`h-px mx-4 shrink-0 ${isLight ? "bg-[hsl(200_15%_88%)]" : "bg-[hsl(200_28%_13%)]"}`} />
                <div className="p-4 shrink-0">
                  <p className={`text-[10px] font-semibold uppercase tracking-widest ${textMuted} mb-1.5`}>
                    {tr("common.about", { defaultValue: "About" })}
                  </p>
                  <p title={enriched.about} className={`text-xs leading-relaxed ${textSecondary} line-clamp-3`}>
                    {enriched.about}
                  </p>
                </div>
              </>
            )}
          </aside>

          {/* ── Main chat column ── */}
          <div className="relative flex flex-col flex-1 min-w-0 min-h-0">
            {/* Upload retention disclaimer — floats top-left, auto-hides after 20s */}
            {showUploadDisclaimer && (
              <div className={`absolute top-3 left-3 z-20 flex items-start gap-2 max-w-[280px] px-3 py-2.5 rounded-xl border backdrop-blur-sm shadow-md ${
                isLight
                  ? "bg-white/80 border-[hsl(200_15%_88%)] text-[hsl(200_30%_30%)]"
                  : "bg-[hsl(200_25%_10%)/85%] border-[hsl(200_30%_18%)] text-[hsl(200_15%_70%)]"
              }`}>
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                <span className="text-[11px] leading-snug flex-1">
                  Uploaded files are stored securely and will be automatically deleted after <strong>30 days</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => { clearTimeout(disclaimerTimerRef.current); setShowUploadDisclaimer(false); }}
                  aria-label="Dismiss"
                  className="shrink-0 mt-0.5 opacity-50 hover:opacity-80 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            {/* File error popup — shown on validation failure, auto-hides after 5s */}
            {fileErrorMsg && (
              <div className={`absolute top-3 right-3 z-20 flex items-start gap-2 max-w-[300px] px-3 py-2.5 rounded-xl border backdrop-blur-sm shadow-md ${
                isLight
                  ? "bg-white/90 border-red-200 text-[hsl(200_30%_30%)]"
                  : "bg-[hsl(200_25%_10%)/90%] border-red-900/60 text-[hsl(200_15%_70%)]"
              }`}>
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                <span className="text-[11px] leading-snug flex-1">{fileErrorMsg}</span>
                <button
                  type="button"
                  onClick={() => { clearTimeout(fileErrorTimerRef.current); setFileErrorMsg(null); }}
                  aria-label="Dismiss"
                  className="shrink-0 mt-0.5 opacity-50 hover:opacity-80 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            {/* Messages scroll area */}
            <div ref={messagesScrollRef} className="flex-1 overflow-y-auto">
              <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
                {/* Top sentinel — triggers loading older messages when visible */}
                <div ref={messagesTopRef} className="h-px" />
                {isCreatingSession && (
                  <div className="space-y-5 animate-pulse">
                    {/* LLM response skeleton */}
                    <div className="flex gap-3 justify-start">
                      <div
                        className={`h-8 w-8 rounded-xl flex-shrink-0 ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                      />
                      <div className="space-y-2 pt-1">
                        <div
                          className={`h-3 w-48 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                        />
                        <div
                          className={`h-3 w-36 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                        />
                        <div
                          className={`h-3 w-52 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                        />
                      </div>
                    </div>
                    {/* User message skeleton */}
                    <div className="flex gap-3 justify-end">
                      <div
                        className={`h-10 w-44 rounded-2xl rounded-tr-sm ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                      />
                      <div
                        className={`h-8 w-8 rounded-xl flex-shrink-0 ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                      />
                    </div>
                  </div>
                )}
                {messagesLoading && (
                  <div className="space-y-5 animate-pulse">
                    {/* LLM response skeleton */}
                    <div className="flex gap-3 justify-start">
                      <div
                        className={`h-8 w-8 rounded-xl flex-shrink-0 ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                      />
                      <div className="space-y-2 pt-1">
                        <div
                          className={`h-3 w-48 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                        />
                        <div
                          className={`h-3 w-36 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                        />
                        <div
                          className={`h-3 w-52 rounded-full ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                        />
                      </div>
                    </div>
                    {/* User message skeleton */}
                    <div className="flex gap-3 justify-end">
                      <div
                        className={`h-10 w-44 rounded-2xl rounded-tr-sm ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                      />
                      <div
                        className={`h-8 w-8 rounded-xl flex-shrink-0 ${isLight ? "bg-[hsl(200_15%_82%)]" : "bg-[hsl(200_25%_20%)]"}`}
                      />
                    </div>
                  </div>
                )}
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
                      {msg.role === "user" ? (
                        <div className="flex flex-col items-end gap-1.5 max-w-[80%]">
                          <div
                            className="text-sm leading-relaxed rounded-2xl rounded-tr-sm text-white px-4 py-3 shadow-sm"
                            style={{ background: accentColor }}
                          >
                            <CollapsibleUserMessage content={msg.content} />
                          </div>
                          {msg.attachments?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 justify-end">
                              {msg.attachments.map((att) => (
                                <div
                                  key={att.attachment_id}
                                  title={att.filename}
                                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${border} ${cardBg} max-w-[180px]`}
                                >
                                  <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                                  <span className={`truncate ${textSecondary}`}>{att.filename}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className={`max-w-[80%] text-sm leading-relaxed ${textPrimary}`}>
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
                              isUserMessage={false}
                            />
                          )}
                        </div>
                      )}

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
                          title={q}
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
            <div className={`relative shrink-0 border-t ${border} ${cardBg} px-4 py-3`}>
              {/* Supported formats tooltip — shown when hovering the paperclip button */}
              {showAttachTooltip && (
                <div className={`absolute bottom-full left-4 mb-2 z-20 px-3 py-2.5 rounded-xl border shadow-md pointer-events-none ${
                  isLight
                    ? "bg-white border-[hsl(200_15%_88%)] text-[hsl(200_30%_30%)]"
                    : "bg-[hsl(200_25%_10%)] border-[hsl(200_30%_18%)] text-[hsl(200_15%_70%)]"
                }`}>
                  <p className={`text-[10px] font-semibold mb-2 ${textMuted}`}>Supported formats</p>
                  <div className="space-y-1.5 max-w-[280px]">
                    {SUPPORTED_FORMAT_GROUPS.map((group) => (
                      <div key={group.label}>
                        <p className={`text-[9px] font-semibold uppercase tracking-wider mb-1 opacity-60 ${textMuted}`}>{group.label}</p>
                        <div className="flex flex-wrap gap-1">
                          {group.items.map((fmt) => (
                            <span key={fmt} className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${metaChipBg}`}>
                              {fmt}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className={`text-[10px] mt-2 ${textMuted}`}>Max size: 25 MB per file</p>
                </div>
              )}
              {/* Hidden file input — triggered by the paperclip button */}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={ACCEPT_ATTR}
                onChange={handleFileSelect}
              />
              <form
                onSubmit={handleSubmit}
                className="max-w-4xl mx-auto flex items-end gap-2"
              >
                {/* Multi-line textarea — Enter sends, Shift+Enter inserts newline */}
                <div
                  className={`flex-1 flex flex-col rounded-2xl border ${inputBorder} ${inputBg} focus-within:ring-2 ${a.focusRing} transition-all`}
                >
                  {/* Attachment chips */}
                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-3 pt-2.5">
                      {attachments.map((att) => (
                        <div
                          key={att.uid}
                          title={att.name}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${border} ${cardBg} max-w-[180px]`}
                        >
                          {att.status === "uploading" && (
                            <Loader2 className="h-3 w-3 shrink-0 animate-spin" style={{ color: accentColor }} />
                          )}
                          {att.status === "ready" && (
                            <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                          )}
                          {att.status === "error" && (
                            <span className="shrink-0 text-red-400 font-bold text-[10px] leading-none">!</span>
                          )}
                          <span className={`truncate ${textSecondary}`}>{att.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att)}
                            className={`shrink-0 ${textMuted} hover:opacity-70 transition-opacity`}
                            aria-label={`Remove ${att.name}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Textarea row with paperclip */}
                  <div className="flex items-center px-3 py-1 gap-2">
                    {/* Paperclip upload button */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      onMouseEnter={() => setShowAttachTooltip(true)}
                      onMouseLeave={() => setShowAttachTooltip(false)}
                      disabled={isTyping}
                      aria-label="Attach file"
                      className={`shrink-0 h-8 w-8 flex items-center justify-center rounded-lg transition-opacity disabled:opacity-40 ${textMuted} hover:opacity-70`}
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>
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
                          if (input.trim() && !isTyping && !isUploading) {
                            const readyAttachments = attachments.filter((a) => a.status === "ready");
                            const readyIds = readyAttachments.map((a) => a.attachmentId);
                            const readyMeta = readyAttachments.map((a) => ({ attachment_id: a.attachmentId, filename: a.name }));
                            setAttachments([]);
                            addMessageNew(input, { attachmentIds: readyIds, attachmentMeta: readyMeta });
                          }
                        }
                      }}
                      placeholder={tr("ppl.chat.askAnything", {
                        defaultValue: "Ask {{name}} anything...",
                        name: agent.name,
                      })}
                      className={`flex-1 min-h-[44px] max-h-[160px] py-2.5 bg-transparent text-sm ${textPrimary} placeholder:${textMuted} focus:outline-none resize-none leading-relaxed`}
                      style={{ overflowY: "hidden", scrollbarWidth: "thin" }}
                      disabled={isTyping}
                    />
                  </div>
                </div>

                {/* Send button */}
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping || isUploading}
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

/**
 * Linkifies URLs within plain text.
 * Security: uses rel="noreferrer" on all external links.
 */
function renderLinkifiedText(text, keyPrefix, isUserMessage = false) {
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
      // Standard hyperlink styling: colored + underlined so it visually reads as
      // a link. User bubbles have a colored background with white text, so we
      // keep those links white but still clearly underlined; assistant bubbles
      // get the conventional blue link color.
      const linkClassName = isUserMessage
        ? "text-white underline decoration-white/70 hover:decoration-white break-all"
        : "text-sky-600 hover:text-sky-700 underline decoration-sky-600/50 hover:decoration-sky-700 break-all";
      return (
        <React.Fragment key={`${keyPrefix}-url-${idx}`}>
          <a href={url} target="_blank" rel="noreferrer" className={linkClassName}>
            {url}
          </a>
          {trailing}
        </React.Fragment>
      );
    }
    return part;
  });
}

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
      if (next[0] === "*" || next[0] === "`") {
        tokens.push({ type: "plain", content: remaining[0] });
        remaining = remaining.slice(1);
      } else {
        const wsIdx = remaining.search(/\s/);
        const chunk = wsIdx === -1 ? remaining : remaining.slice(0, wsIdx);
        tokens.push({ type: "plain", content: chunk });
        remaining = wsIdx === -1 ? "" : remaining.slice(wsIdx);
      }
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
      case "code": {
        // A backtick-wrapped URL should render as a link, not a code badge.
        if (/^https?:\/\/\S+$/.test(token.content.trim())) {
          return <React.Fragment key={k}>{renderLinkifiedText(token.content, k, isUserMessage)}</React.Fragment>;
        }
        return (
          <code key={k} className="px-1.5 py-0.5 rounded text-[11px] font-mono" style={inlineCodeStyle}>
            {token.content}
          </code>
        );
      }
      case "bold":
        return <strong key={k}>{renderLinkifiedText(token.content, k, isUserMessage)}</strong>;
      case "italic":
        return <em key={k}>{renderLinkifiedText(token.content, k, isUserMessage)}</em>;
      default:
        return <React.Fragment key={k}>{renderLinkifiedText(token.content, k, isUserMessage)}</React.Fragment>;
    }
  });
}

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
