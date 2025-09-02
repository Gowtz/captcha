const express = require("express");
const { handleGetOtp, handleVerifyOtp } = require("../controllers/otp.controller");

const router = express.Router();

router.post("/getOtp", handleGetOtp);
router.post("/verifyOtp", handleVerifyOtp);

module.exports = router;


