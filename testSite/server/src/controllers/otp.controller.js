const { requestOtp, verifyOtp } = require("../services/otp.service");

async function handleGetOtp(req, res) {
  try {
    const { action, type, value, valueType, phoneNumber } = req.body || {};
    if (!action || String(action).toLowerCase() !== "request") {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing action. Expected action: 'request'",
        errorCode: "INVALID_ACTION",
      });
    }

    const identifierType = String(type || valueType || "phone").toLowerCase();
    const rawValue = value ?? phoneNumber;

    const { human, otp, expiresInSeconds, key } = requestOtp({
      type: identifierType,
      value: rawValue,
    });

    console.log(
      `[OTP Generated] Target: ${human}, OTP: ${otp}, Expires: ${new Date(
        Date.now() + expiresInSeconds * 1000,
      ).toISOString()}`,
    );

    return res.status(200).json({
      success: true,
      message:
        identifierType === "email"
          ? "OTP sent successfully to your email"
          : "OTP sent successfully to your phone",
      data: {
        identifierType,
        identifier: identifierType === "email" ? human.split(" ")[1] : key,
        expiresInSeconds,
        testOTP: process.env.NODE_ENV !== "production" ? otp : undefined,
      },
    });
  } catch (error) {
    const statusMap = {
      OTP_ALREADY_SENT: 429,
      INVALID_PHONE_FORMAT: 400,
      INVALID_EMAIL_FORMAT: 400,
      PHONE_REQUIRED: 400,
      EMAIL_REQUIRED: 400,
      INVALID_TYPE: 400,
    };
    const status = statusMap[error.code] || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to generate OTP. Please try again.",
      errorCode: error.code || "SERVER_ERROR",
      retryAfter: error.retryAfter,
    });
  }
}

async function handleVerifyOtp(req, res) {
  try {
    const { action, value, otp, type, valueType, phoneNumber } = req.body || {};
    if (!action || String(action).toLowerCase() !== "verify") {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing action. Expected action: 'verify'",
        errorCode: "INVALID_ACTION",
      });
    }

    const rawValue = value ?? phoneNumber;
    const hintedType = (type || valueType || "").toString().toLowerCase();

    const { human, key, sessionToken } = verifyOtp({
      type: hintedType,
      value: rawValue,
      otp,
    });

    console.log(`[OTP Verified Successfully] Target: ${human}`);

    const identifierType = hintedType || (String(rawValue).includes("@") ? "email" : "phone");

    return res.status(200).json({
      success: true,
      message: "Verified successfully",
      data: {
        identifierType,
        identifier: identifierType === "email" ? human.split(" ")[1] : key,
        verified: true,
        verifiedAt: new Date().toISOString(),
        sessionToken,
      },
    });
  } catch (error) {
    const statusMap = {
      OTP_REQUIRED: 400,
      IDENTIFIER_REQUIRED: 400,
      INVALID_PHONE_FORMAT: 400,
      INVALID_EMAIL_FORMAT: 400,
      INVALID_TYPE: 400,
      OTP_NOT_FOUND: 400,
      OTP_EXPIRED: 400,
      TOO_MANY_ATTEMPTS: 429,
      INVALID_OTP: 400,
    };
    const status = statusMap[error.code] || 500;
    const body = {
      success: false,
      message: error.message || "Failed to verify OTP. Please try again.",
      errorCode: error.code || "SERVER_ERROR",
    };
    if (error.code === "INVALID_OTP" && typeof error.attemptsRemaining === "number") {
      body.data = { attemptsRemaining: error.attemptsRemaining };
    }
    return res.status(status).json(body);
  }
}

module.exports = {
  handleGetOtp,
  handleVerifyOtp,
};


