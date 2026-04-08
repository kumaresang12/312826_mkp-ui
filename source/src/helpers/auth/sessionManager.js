
// Session configuration

const SESSION_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
//const SESSION_DURATION = 1 * 60 * 1000;
const SESSION_START_KEY = "session_start_time";


export const getSessionStartTime = () => {
  try {
    const startTime = sessionStorage.getItem(SESSION_START_KEY);
    return startTime ? parseInt(startTime, 10) : null;
  } catch {
    return null;
  }
};

/**
 * Initialize a new session by storing the current timestamp
 */
export const startSession = () => {
  try {
    sessionStorage.setItem(SESSION_START_KEY, Date.now().toString());
    console.log('Session started - will expire in 1 minute (TESTING MODE)');
    // console.log('Session started - will expire in 1 hour'); // PRODUCTION
  } catch (e) {
    console.error("Failed to set session start time:", e);
  }
};

/**
 * Clear the session start time from storage
 */
export const clearSession = () => {
  try {
    sessionStorage.removeItem(SESSION_START_KEY);
  } catch (e) {
    console.error("Failed to clear session start time:", e);
  }
};

export const isSessionValid = () => {
  const startTime = getSessionStartTime();
  if (!startTime) return false;
  
  const elapsed = Date.now() - startTime;
  return elapsed < SESSION_DURATION;
};

export const getSessionRemainingSeconds = () => {
  const startTime = getSessionStartTime();
  if (!startTime) return 0;
  
  const elapsed = Date.now() - startTime;
  const remaining = SESSION_DURATION - elapsed;
  return Math.max(0, Math.floor(remaining / 1000));
};

/**
 * Get session duration constant
 * @returns {number} - Session duration in milliseconds
 */
export const getSessionDuration = () => SESSION_DURATION;
