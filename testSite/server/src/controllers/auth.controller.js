const { verifyTokenExternally } = require("../services/verification.service");

async function handleLogin(req, res) {
  try {
    const { username, password, token } = req.body || {};

    if (!token) {
      return res.status(400).json({ error: "Missing token" });
    }
    if (!username || !password) {
      return res.status(400).json({ error: "Missing username or password" });
    }

    const verification = await verifyTokenExternally(token);
    if (!verification.success) {
      return res.status(403).json({ error: "Verification failed", score: verification.score });
    }

    return res.json({ verification });
  } catch (err) {
    const message = err && err.message ? err.message : "Internal Server Error";
    return res.status(500).json({ error: message });
  }
}

module.exports = { handleLogin };


