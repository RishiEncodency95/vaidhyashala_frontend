export const CONTACT_NAME_MAX_LENGTH = 100;

export function sanitizeContactName(value: string) {
  return value.replace(/[^\p{L}\p{M}\p{Pd} .’'\u200C\u200D]/gu, "");
}

export function sanitizeContactMobile(value: string) {
  return value.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
}

export function getContactNameError(value: string) {
  const name = value.trim();
  if (!name) return "Enter your name.";
  if (name.length > CONTACT_NAME_MAX_LENGTH) return "Use 100 characters or fewer.";
  return /\p{L}/u.test(name) && sanitizeContactName(name) === name ? "" : "Use letters and standard name punctuation.";
}

export function getContactMobileError(value: string) {
  if (!value) return "Enter your mobile number.";
  return /^(?:\d{7,15}|\+[1-9]\d{6,14})$/.test(value) ? "" : "Enter a valid mobile number with 7 to 15 digits.";
}
