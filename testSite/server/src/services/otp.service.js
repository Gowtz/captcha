const crypto = require("crypto");

const otpStorage = new Map();

function generateSixDigitOtp() {
  return crypto.randomInt(100000, 999999).toString();
}

function removeExpiredOtps() {
  const now = Date.now();
  for (const [key, value] of otpStorage.entries()) {
    if (value.expiresAt < now) {
      otpStorage.delete(key);
    }
  }
}

function buildPhoneKey(raw) {
  const sanitized = String(raw).replace(/[\s\-\(\)]/g, "");
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  if (!phoneRegex.test(sanitized)) {
    const error = new Error("Invalid phone number format");
    error.code = "INVALID_PHONE_FORMAT";
    throw error;
  }
  return { key: sanitized, human: `phone ${sanitized}` };
}

function buildEmailKey(raw) {
  const normalized = String(raw).trim().toLowerCase();
  const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
  if (!emailRegex.test(normalized)) {
    const error = new Error("Invalid email format");
    error.code = "INVALID_EMAIL_FORMAT";
    throw error;
  }
  return { key: `email:${normalized}`, human: `email ${normalized}` };
}

function resolveIdentifier(typeHint, value) {
  const type = String(typeHint || (String(value).includes("@") ? "email" : "phone")).toLowerCase();
  if (type === "phone") return buildPhoneKey(value);
  if (type === "email") return buildEmailKey(value);
  const error = new Error("Invalid type. Expected 'phone' or 'email'");
  error.code = "INVALID_TYPE";
  throw error;
}

function requestOtp({ type, value }) {
  if (!value) {
    const error = new Error(type === "email" ? "Email is required" : "Phone number is required");
    error.code = type === "email" ? "EMAIL_REQUIRED" : "PHONE_REQUIRED";
    throw error;
  }

  removeExpiredOtps();
  const { key, human } = resolveIdentifier(type, value);

  const existing = otpStorage.get(key);
  if (existing && existing.expiresAt > Date.now()) {
    const timeRemaining = Math.ceil((existing.expiresAt - Date.now()) / 1000);
    const error = new Error(`Please wait ${timeRemaining} seconds before requesting a new OTP`);
    error.code = "OTP_ALREADY_SENT";
    error.retryAfter = timeRemaining;
    throw error;
  }

  const otp = generateSixDigitOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  otpStorage.set(key, { otp, expiresAt, attempts: 0, createdAt: Date.now() });

  return { key, human, otp, expiresInSeconds: 300 };
}

function verifyOtp({ type, value, otp }) {
  if (!otp) {
    const error = new Error("OTP is required");
    error.code = "OTP_REQUIRED";
    throw error;
  }
  if (!value) {
    const error = new Error("Identifier value is required (phone or email)");
    error.code = "IDENTIFIER_REQUIRED";
    throw error;
  }

  removeExpiredOtps();
  const { key, human } = resolveIdentifier(type, value);

  const stored = otpStorage.get(key);
  if (!stored) {
    const error = new Error("OTP not found or expired. Please request a new OTP.");
    error.code = "OTP_NOT_FOUND";
    throw error;
  }
  if (stored.expiresAt < Date.now()) {
    otpStorage.delete(key);
    const error = new Error("OTP has expired. Please request a new OTP.");
    error.code = "OTP_EXPIRED";
    throw error;
  }
  if (stored.attempts >= 3) {
    otpStorage.delete(key);
    const error = new Error("Too many failed attempts. Please request a new OTP.");
    error.code = "TOO_MANY_ATTEMPTS";
    throw error;
  }

  const sanitizedOtp = String(otp).trim();
  if (stored.otp !== sanitizedOtp) {
    stored.attempts += 1;
    const error = new Error(`Invalid OTP. ${3 - stored.attempts} attempt(s) remaining.`);
    error.code = "INVALID_OTP";
    error.attemptsRemaining = 3 - stored.attempts;
    throw error;
  }

  otpStorage.delete(key);
  const sessionToken = crypto.randomBytes(32).toString("hex");
  return { key, human, sessionToken };
}

module.exports = {
  requestOtp,
  verifyOtp,
};


