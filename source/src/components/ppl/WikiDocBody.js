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

    const fetchWiki = async (url) => {
      const res = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "text/plain" },
      });
      return res;
    };

    (async () => {
      try {
        if (cancelled) return;
        
        let res;
        try {
          res = await fetchWiki(src);
        } catch (fetchErr) {
          // Primary fetch threw error (network/CORS) → try backup or fail
          console.error("WikiDocBody primary fetch error:", fetchErr);
          if (backupSrc) {
            try {
              res = await fetchWiki(backupSrc);
            } catch (backupErr) {
              // Both failed - this is a load failure, not "wiki not present"
              console.error("WikiDocBody backup fetch error:", backupErr);
              if (!cancelled) setError("Failed to load wiki content");
              return;
            }
          } else {
            // No backup and primary failed - load failure
            if (!cancelled) setError("Failed to load wiki content");
            return;
          }
        }
        
        // If primary returned 404/403, try backup
        if (!res.ok && (res.status === 404 || res.status === 403) && backupSrc) {
          try {
            res = await fetchWiki(backupSrc);
          } catch (backupErr) {
            // Backup fetch threw error - this is a load failure
            console.error("WikiDocBody backup fetch error:", backupErr);
            if (!cancelled) setError("Failed to load wiki content");
            return;
          }
        }

        // HTTP 200 OK - Display wiki content
        if (res.ok) {
          const text = await res.text();
          if (!cancelled) {
            const parsed = parseTxtToSections(text);
            setSections(parsed);
            // If content parsed but empty, that's wiki not present
            if (parsed.length === 0) {
              setWikiNotPresent(true);
            }
          }
          return;
        }

        // Read response body for error analysis
        let responseText = "";
        try {
          responseText = await res.text();
        } catch (e) {
          responseText = "";
        }
        
        const lowerText = responseText.toLowerCase();
        const status = res.status;

        // Status 0 typically means CORS error or network issue → "Failed to load"
        if (status === 0) {
          if (!cancelled) setError("Failed to load wiki content");
          return;
        }

        // HTTP 404 - Wiki not present
        if (status === 404) {
          if (!cancelled) setWikiNotPresent(true);
          return;
        }

        // HTTP 403 - Check specific error type
        if (status === 403) {
          // NoSuchKey specifically means file doesn't exist → "Wiki not present"
          if (lowerText.includes("nosuchkey")) {
            if (!cancelled) setWikiNotPresent(true);
            return;
          }
          
          // AccessDenied can mean file doesn't exist OR permission issue
          // Check for signature/auth errors first → "Failed to load"
          if (lowerText.includes("signature") ||
              lowerText.includes("signaturedoesnotmatch") ||
              lowerText.includes("expired") ||
              lowerText.includes("requesttimetooskewed") ||
              lowerText.includes("invalidaccesskeyid") ||
              lowerText.includes("credential") ||
              lowerText.includes("token")) {
            if (!cancelled) setError("Failed to load wiki content");
            return;
          }
          
          // Plain AccessDenied without auth errors → "Wiki not present"
          if (lowerText.includes("accessdenied")) {
            if (!cancelled) setWikiNotPresent(true);
            return;
          }
          
          // Unknown 403 - treat as load failure to be safe
          if (!cancelled) setError("Failed to load wiki content");
          return;
        }

        // HTTP 5xx - Server error → "Failed to load wiki content"
        if (status >= 500 && status < 600) {
          if (!cancelled) setError("Failed to load wiki content");
          return;
        }

        // Any other HTTP error → "Failed to load wiki content"
        if (!cancelled) setError("Failed to load wiki content");

      } catch (e) {
        // Any uncaught errors → "Failed to load wiki content"
        console.error("WikiDocBody error:", e);
        if (!cancelled) setError("Failed to load wiki content");
      } finally {
        if (!cancelled) setLoading(false);
      }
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
