export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const DUMMY_EMAIL_LOCALS = new Set([
  "abc",
  "abcd",
  "xyz",
  "test",
  "testing",
  "demo",
  "fake",
  "temp",
  "dummy",
  "sample",
  "example",
  "asdf",
  "qwerty",
  "none",
  "na",
  "null",
  "123",
  "1234",
  "12345",
  "123456",
  "1234567890",
]);

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "example.com",
  "test.com",
  "mailinator.com",
  "tempmail.com",
  "yopmail.com",
  "guerrillamail.com",
  "10minutemail.com",
  "throwawaymail.com",
]);

const DUMMY_PHONE_SEQUENCES = new Set([
  "1234567890",
  "0123456789",
  "9876543210",
  "0987654321",
]);

export function isValidEmail(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim().toLowerCase();
  if (!EMAIL_REGEX.test(trimmed)) return false;
  const [local, domain] = trimmed.split("@");
  if (!local || !domain) return false;
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) return false;
  if (DUMMY_EMAIL_LOCALS.has(local)) return false;
  if (/^(.)\1+$/.test(local)) return false;
  return true;
}

export function isValidPhoneDigits(digits, dialCode = "+91") {
  const clean = String(digits || "").replace(/\D/g, "");
  if (!clean) return false;
  if (/^(\d)\1+$/.test(clean)) return false;
  if (DUMMY_PHONE_SEQUENCES.has(clean)) return false;
  if (dialCode === "+91") {
    return /^[6-9]\d{9}$/.test(clean);
  }
  return clean.length >= 7 && clean.length <= 15;
}

export function isValidPhone(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const match = trimmed.match(/^(\+\d{1,4})\s*(.*)$/);
  if (match) {
    return isValidPhoneDigits(match[2], match[1]);
  }
  return isValidPhoneDigits(trimmed, "+91");
}
