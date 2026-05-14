import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const ToastView = ({ message, duration = 10000, onDone }) => {
  const [progress, setProgress] = useState(100);
  const [seconds, setSeconds] = useState(duration / 1000);

  useEffect(() => {
    let start = Date.now();
    let frame;

    const tick = () => {
      const elapsed = Date.now() - start;

      const percent = Math.max(
        0,
        100 - (elapsed / duration) * 100
      );

      setProgress(percent);
      setSeconds(Math.ceil((duration - elapsed) / 1000));

      if (percent <= 0) {
        onDone();
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, onDone]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -15, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{
        duration: 0.25,
        ease: [0.22, 1, 0.36, 1]
      }}
      style={{
        position: "relative",
        minWidth: "360px",
        borderRadius: "14px",
        overflow: "hidden",
        fontFamily: "var(--font-sans)",

        /*  GLASS (light theme version) */
        background: "hsl(var(--card) / 0.78)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: "1px solid hsl(var(--border) / 0.45)",
        boxShadow: "0 10px 35px rgba(0,0,0,0.15)",
        color: "hsl(var(--foreground))"
      }}
    >
      {/* CONTENT */}
      <div style={{ padding: "14px 16px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontWeight: 600,
            fontSize: "14px",
            color: "hsl(var(--foreground))"
          }}
        >
          <span style={{ color: "hsl(var(--destructive))", fontSize: "16px" }}>
            ⚠️
          </span>

          <span>{message}</span>
        </div>

        {/* COUNTDOWN */}
        <div
          style={{
            marginTop: "6px",
            fontSize: "12px",
            color: "hsl(var(--muted-foreground))"
          }}
        >
          Redirecting in {seconds}s
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div
        style={{
          height: "3px",
          width: "100%",
          background: "hsl(var(--border) / 0.5)"
        }}
      >
        <motion.div
          style={{
            height: "100%",
            background: "hsl(var(--destructive))"
          }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: "linear", duration: 0.1 }}
        />
      </div>
    </motion.div>
  );
};

export default ToastView;