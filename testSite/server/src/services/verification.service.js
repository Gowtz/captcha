const axios = require("axios");

async function verifyTokenExternally(token) {
  const url = process.env.GATEKEEPER_VERIFY_URL || "http://localhost:8001/siteverify";
  const secret = process.env.GATEKEEPER_SECRET || "demo-site-secret-67890";
  const response = await axios.post(url, { secret, token });
  return response.data;
}

module.exports = { verifyTokenExternally };


