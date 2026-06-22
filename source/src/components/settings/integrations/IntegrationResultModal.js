import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";

/**
 * Common success/error popup for all Integration sections.
 * DialogContent already includes a built-in X close button.
 */
export default function IntegrationResultModal({ open, type, message, onClose }) {
  const { t: tr } = useTranslation();
  const isSuccess = type === "success";

  return (
    <Dialog open={!!open} onOpenChange={(val) => { if (!val) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>
            {isSuccess
              ? tr("common.success", { defaultValue: "Success" })
              : tr("common.failed", { defaultValue: "Failed" })}
          </DialogTitle>
          {message && <DialogDescription>{message}</DialogDescription>}
        </DialogHeader>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 20px",
              borderRadius: 8,
              background: "hsl(var(--primary))",
              color: "white",
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            {tr("common.ok", { defaultValue: "OK" })}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
