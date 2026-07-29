/**
 * apiFetch — REST client aligned with mkp-api cookie-session auth.
 *
 * Usage:
 *   import { apiFetch } from "@/helpers/apiFetch";
 *   const res = await apiFetch(url, { method: "POST", body: JSON.stringify(payload) });
 *
 * Sends credentials: 'include' (canvas_bff_session). Does not attach Bearer tokens.
 * On 401, notifies the Canvas shell via auth:required.
 *
 * @module apiFetch
 */

import { emitCanvasEvent } from "@riai/canvas-contracts";
import ToastController from "@/shared-components/GlobalToastAlert/ToastController";
import { mkpApiFetch } from "@/helpers/mkpApi";

let isHandling401 = false;

/**
 * @param {string} url - Absolute URL, or path relative to API_URL (mkp-api).
 * @param {RequestInit} [options={}]
 * @returns {Promise<Response>}
 */
export async function apiFetch(url, options = {}) {
  const response = await mkpApiFetch(url, options);

  if (response.status !== 401) {
    return response;
  }

  if (!isHandling401) {
    isHandling401 = true;
    ToastController.show("Session expired. Please login again.", {
      onFinish: () => {
        emitCanvasEvent("auth:required");
        // CanvasAuthBridge also listens for this legacy DOM event.
        window.dispatchEvent(new CustomEvent("canvas-auth-required"));
        isHandling401 = false;
      },
    });
  }

  throw new Error("Unauthorized — session expired.");
}
