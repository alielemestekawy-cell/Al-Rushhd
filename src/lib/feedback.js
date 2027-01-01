// Feedback & suggestions (Ali, 2027-01-02): one More tile opens the
// user's own mail app addressed to Rushd's dedicated alias. No
// account, form, server or tracking inside Rushd — nothing is sent
// until the user presses send in their mail app. The +rushd alias
// delivers to Ali's primary mailbox and keeps app mail separable.
export const FEEDBACK_EMAIL = 'alielemestekawy+rushd@gmail.com';

export const feedbackMailto = ({ appName = 'Rushd', label = '', body = '', language = '' } = {}) => {
  const subject = `${appName} — ${label}`.trim();
  const text = String(body).replace('{language}', String(language));
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
};
