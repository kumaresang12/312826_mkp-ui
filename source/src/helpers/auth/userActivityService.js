//logout after 30 minutes of inactivity
const USER_ACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

let lastActivityAt = Date.now();

export const markUserActivity = () => {
  lastActivityAt = Date.now();
};

export const isUserActive = () =>
  Date.now() - lastActivityAt < USER_ACTIVITY_TIMEOUT_MS;

export const getLastActivityAt = () => lastActivityAt;

export default {
  markUserActivity,
  isUserActive,
  getLastActivityAt,
};
