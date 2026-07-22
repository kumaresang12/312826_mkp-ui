import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, AlertTriangle, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { accent, usePPLTheme } from "./PPLThemeContext";
 
const MotionDiv = motion.div;
 
// Parse txt file into sections: title followed by content paragraph
function parseTxtToSections(text) {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  const sections = [];
  let i = 0;
 
  // Skip the first line if it's a main title (agent name)
  if (lines.length > 0 && lines[0] && !lines[0].includes(":")) {
    i = 1;
  }
 
  while (i < lines.length) {
    const title = lines[i];
    i++;
    // Collect content lines until next section title (short line followed by paragraph)
    let content = "";
    while (i < lines.length) {
      const nextLine = lines[i];
      // If it's a short line (likely a title) and the following line exists and is longer, break
      if (nextLine.length < 30 && i + 1 < lines.length && lines[i + 1].length > 40) {
        break;
      }
      content += (content ? " " : "") + nextLine;
      i++;
    }
    if (title && content) {
      sections.push({ title, content });
    }
  }
  return sections;
}
 
export default function WikiDocBody({ src, backupSrc, content, t, light, expandedWiki, setExpandedWiki }) {
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [wikiNotPresent, setWikiNotPresent] = useState(false);
 
  useEffect(() => {
    // If raw content is provided, use it directly (for local testing)
    if (content) {
      const parsed = parseTxtToSections(content);
      setSections(parsed);
      setLoading(false);
      return;
    }

    if (!src) {
      setLoading(false);
      setWikiNotPresent(true);
      return;
    }
    
    let cancelled = false;
    setLoading(true);
    setError("");
    setSections([]);
    setWikiNotPresent(false);

    const fetchWiki = (url) => fetch(url, {
      method: "GET",
      // S3 signed URLs must not receive cookies; sending credentials can also
      // trigger CORS failures that surface as generic network errors.
      credentials: "omit",
      headers: { Accept: "text/plain" },
    });

    // Classify a non-OK S3 response. S3 uses different codes depending on
    // bucket permissions: 404 NoSuchKey when ListBucket is granted, otherwise
    // 403 AccessDenied for a missing object. We treat both as "missing".
    // Truly broken responses (bad signature, expired URL, 5xx, CORS) are
    // classified as "error".
    const classifyFailure = async (response) => {
      if (response.status === 404) return "missing";

      if (response.status === 403) {
        let body = "";
        try {
          body = (await response.clone().text()) || "";
        } catch {
          body = "";
        }
        const lower = body.toLowerCase();
        // Real auth/signature problems → error, not missing.
        if (
          lower.includes("signaturedoesnotmatch") ||
          lower.includes("invalidsignature") ||
          lower.includes("expiredtoken") ||
          lower.includes("request has expired")
        ) {
          return "error";
        }
        // NoSuchKey, AccessDenied, or empty body on a signed URL → object is
        // effectively not there.
        return "missing";
      }

      return "error";
    };

    const loadWiki = async (url) => {
      console.log("[WikiDocBody] fetching", url);
      let response;
      try {
        response = await fetchWiki(url);
      } catch (fetchError) {
        console.error("[WikiDocBody] fetch threw (network/CORS)", fetchError);
        return { status: "error", reason: "fetch-threw" };
      }

      console.log("[WikiDocBody] response", {
        url,
        status: response.status,
        ok: response.ok,
        type: response.type,
        contentType: response.headers.get("content-type"),
      });

      if (response.ok) {
        let text = "";
        try {
          text = await response.text();
        } catch (readError) {
          console.error("[WikiDocBody] body read error", readError);
          return { status: "error", reason: "body-read-failed" };
        }
        const parsed = parseTxtToSections(text);
        console.log("[WikiDocBody] 200 OK", {
          bodyLength: text.length,
          firstChars: text.slice(0, 120),
          parsedSections: parsed.length,
        });
        return parsed.length
          ? { status: "found", sections: parsed }
          : { status: "missing", reason: "empty-or-unparsable-body" };
      }

      const failure = await classifyFailure(response);
      console.log("[WikiDocBody] non-OK classified as", failure, "for status", response.status);
      return { status: failure, reason: `http-${response.status}` };
    };

    (async () => {
      if (cancelled) return;

      // Always try the primary URL first, then fall back to the backup URL
      // regardless of whether the primary was "missing" or "error" — the
      // backup is precisely there to cover both scenarios.
      let result = await loadWiki(src);
      if (result.status !== "found" && backupSrc && backupSrc !== src) {
        const backupResult = await loadWiki(backupSrc);
        // Prefer the backup outcome unless it's strictly worse than primary.
        // Priority: found > missing > error.
        if (
          backupResult.status === "found" ||
          (backupResult.status === "missing" && result.status === "error")
        ) {
          result = backupResult;
        }
      }

      if (cancelled) return;

      console.log("[WikiDocBody] final result", { src, backupSrc, result });

      if (result.status === "found") {
        setSections(result.sections);
      } else if (result.status === "missing") {
        setWikiNotPresent(true);
      } else {
        setError("Failed to load wiki content");
      }
      setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [src, content, backupSrc]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className={`mr-2 h-6 w-6 animate-spin ${a.softText}`} />
        <span className={`text-sm ${t.textMuted}`}>Loading wiki…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 py-16 rounded-xl ${light ? "bg-[hsl(0_72%_50%/0.06)]" : "bg-[hsl(0_72%_50%/0.1)]"}`}>
        <AlertTriangle className="h-5 w-5 text-[hsl(0_72%_55%)] shrink-0" />
        <p className={`text-sm font-medium ${t.textPrimary}`}>Failed to load wiki content</p>
      </div>
    );
  }

  if (wikiNotPresent || !sections.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-2">
        <BookOpen className={`h-8 w-8 ${t.textMuted}`} />
        <p className={`text-sm ${t.textMuted}`}>Wiki not present</p>
      </div>
    );
  }
 
  return (
    <div className="divide-y divide-[hsl(200_15%_90%)]">
      {sections.map((ws, i) => (
        <div key={i} className="px-6">
          <button onClick={() => setExpandedWiki(expandedWiki === i ? -1 : i)}
            className={`flex items-center justify-between w-full py-4 text-left`}>
            <span className={`text-sm font-medium ${t.textPrimary}`}>{ws.title}</span>
            {expandedWiki === i ? <ChevronDown className={`h-4 w-4 ${t.textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${t.textMuted}`} />}
          </button>
          <AnimatePresence>
            {expandedWiki === i && (
              <MotionDiv initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <p className={`text-sm ${t.textSecondary} leading-relaxed pb-4`}>{ws.content}</p>
              </MotionDiv>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
