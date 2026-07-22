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
      // CloudFront authorization is supplied through the application's
      // session cookies as well as the signed URL parameters. This matches
      // the manifest request in AgentDetailPanel.
      credentials: "include",
      headers: { Accept: "text/plain" },
    });

    const hasCloudFrontCredentials = (url) => {
      try {
        const signedUrl = new URL(url, window.location.origin);
        return ["Key-Pair-Id", "Policy", "Signature"].every((key) => {
          const value = signedUrl.searchParams.get(key);
          return value && value !== "undefined" && value !== "null";
        });
      } catch {
        return false;
      }
    };

    // S3 returns AccessDenied for a missing object when its ListBucket
    // permission is unavailable. Treat that as missing only for an otherwise
    // authenticated CloudFront request; invalid signing and transport errors
    // must remain fetch failures.
    const classifyFailure = async (response, authenticated) => {
      if (response.status === 404) return "missing";

      if (response.status === 403) {
        let body = "";
        try {
          body = (await response.clone().text()) || "";
        } catch {
          body = "";
        }
        const errorBody = body.toLowerCase();
        if (errorBody.includes("nosuchkey")) return "missing";
        if (
          errorBody.includes("signaturedoesnotmatch") ||
          errorBody.includes("invalidsignature") ||
          errorBody.includes("expiredtoken") ||
          errorBody.includes("request has expired") ||
          errorBody.includes("missing key-pair-id") ||
          errorBody.includes("invalid policy")
        ) {
          return "error";
        }
        return authenticated && (errorBody.includes("accessdenied") || !errorBody)
          ? "missing"
          : "error";
      }

      return "error";
    };

    const loadWiki = async (url) => {
      let response;
      try {
        response = await fetchWiki(url);
      } catch (fetchError) {
        console.error("WikiDocBody fetch error:", fetchError);
        return { status: "error", reason: "fetch-threw" };
      }

      if (response.ok) {
        let text = "";
        try {
          text = await response.text();
        } catch (readError) {
          console.error("WikiDocBody content read error:", readError);
          return { status: "error", reason: "body-read-failed" };
        }
        const parsed = parseTxtToSections(text);
        if (parsed.length) return { status: "found", sections: parsed };

        // An empty file is equivalent to an absent wiki. Non-empty content
        // that cannot be parsed is corrupt/unsupported wiki data.
        return text.trim()
          ? { status: "error", reason: "unparsable-content" }
          : { status: "missing", reason: "empty-content" };
      }

      const failure = await classifyFailure(response, hasCloudFrontCredentials(url));
      return { status: failure, reason: `http-${response.status}` };
    };

    (async () => {
      if (cancelled) return;

      const primaryResult = await loadWiki(src);
      let result = primaryResult;
      if (result.status !== "found" && backupSrc && backupSrc !== src) {
        const backupResult = await loadWiki(backupSrc);
        if (backupResult.status === "found") {
          result = backupResult;
        } else if (primaryResult.status === "missing" && backupResult.status === "missing") {
          // Display "Wiki not present" only after every supported location
          // explicitly confirms that the wiki does not exist.
          result = { status: "missing" };
        } else {
          // A failure at either location must never be hidden as "missing".
          result = { status: "error" };
        }
      }

      if (cancelled) return;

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
