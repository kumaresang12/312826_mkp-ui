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

  // Skip the first line if it looks like a main title (agent name placeholder or short header)
  if (lines.length > 0) {
    const first = lines[0];
    // Skip if it's a << ... >> placeholder or a standalone title line with no section following immediately
    if (first.startsWith("<<") || (!first.includes("<<") && lines[1] && !lines[1].includes("<<"))) {
      i = 1;
    }
  }

  // A line is a section heading if it does NOT contain << or >> markers
  const isHeading = (line) => !line.includes("<<") && !line.includes(">>");

  while (i < lines.length) {
    if (isHeading(lines[i])) {
      const title = lines[i];
      i++;
      // Collect all non-heading lines as content until the next heading
      const contentLines = [];
      while (i < lines.length && !isHeading(lines[i])) {
        // Strip << and >> markers from content placeholders
        const stripped = lines[i].replace(/^<<\s*/g, "").replace(/\s*>>$/g, "").trim();
        if (stripped) contentLines.push(stripped);
        i++;
      }
      if (title) {
        sections.push({ title, content: contentLines.join(" ") || "" });
      }
    } else {
      i++;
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

  useEffect(() => {
    // If raw content is provided, use it directly (for local testing)
    if (content) {
      const parsed = parseTxtToSections(content);
      setSections(parsed);
      setLoading(false);
      return;
    }

    if (!src) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setSections([]);

    (async () => {
      try {
        if (cancelled) return;
        let res = await fetch(src, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "text/plain" },
        });
        if (!res.ok) {
          if (backupSrc) {
            res = await fetch(backupSrc, {
              method: "GET",
              credentials: "include",
              headers: { Accept: "text/plain" },
            });
            if (!res.ok) {
              const text = await res.text().catch(() => "");
              throw new Error(`Fetch failed: ${res.status} ${res.statusText} ${text}`);
            }
          }
          else {
            const text = await res.text().catch(() => "");
            throw new Error(`Fetch failed: ${res.status} ${res.statusText} ${text}`);
          }
        }
        const text = await res.text();
        if (!cancelled) {
          const parsed = parseTxtToSections(text);
          setSections(parsed);
        }
      } catch (e) {
        console.error("WikiDocBody fetch error:", e);
        if (!cancelled) setError(e?.message ?? "Failed to load wiki content");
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
      <div className="flex flex-col items-center justify-center py-16 gap-2">
        <BookOpen className={`h-8 w-8 ${t.textMuted}`} />
        <p className={`text-sm ${t.textMuted}`}>Wiki is not available.</p>
      </div>
    );
  }

  if (!sections.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-2">
        <BookOpen className={`h-8 w-8 ${t.textMuted}`} />
        <p className={`text-sm ${t.textMuted}`}>No wiki content available.</p>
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
