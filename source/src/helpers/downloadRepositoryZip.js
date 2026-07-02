import { apiFetch } from "@/helpers/apiFetch";

const getApiBaseUrl = () =>
  String(process.env.API_URL || "http://localhost:8030").replace(/\/+$/, "");

export async function downloadRepositoryZip(payload) {
  const response = await apiFetch(`${getApiBaseUrl()}/repo/download`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let message = "Failed to download repository";

    try {
      const error = await response.json();
      message = error.detail || message;
    } catch {
      // Ignore non-JSON error response
    }

    throw new Error(message);
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "repository.zip";
  document.body.appendChild(link);
  link.click();

  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}