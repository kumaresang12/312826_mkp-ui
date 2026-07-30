/**
 * Module-level (not per-component-instance) throttle so a "Run Agent" click
 * doesn't trigger more than one incrementAgentRunCount call per asset within
 * a 5 second window, even if the card re-mounts (list re-filter/re-sort/pagination).
 */
const lastIncrementAtByAssetId = new Map();
const THROTTLE_MS = 5000;

/**
 * Returns true (and records the attempt) if it's OK to call the increment
 * mutation for this assetId right now; false if it was already called within
 * the last 5 seconds.
 * @param {string} assetId
 * @returns {boolean}
 */
export function canIncrementAgentRunCount(assetId) {
  if (!assetId) return false;
  const now = Date.now();
  const lastAt = lastIncrementAtByAssetId.get(assetId);
  if (lastAt && now - lastAt < THROTTLE_MS) {
    return false;
  }
  lastIncrementAtByAssetId.set(assetId, now);
  return true;
}
