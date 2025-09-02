require("dotenv").config();
const express = require("express");
const cors = require("cors");

const { createCorsOptions } = require("./utils/corsOptions");
const healthRouter = require("./routes/health.routes");
const otpRouter = require("./routes/otp.routes");
const authRouter = require("./routes/auth.routes");

const app = express();
const port = process.env.PORT || 4001;

app.use(cors(createCorsOptions()));
app.use(express.json());
app.set("trust proxy", true);

app.use("/health", healthRouter);
app.use("/", otpRouter);
app.use("/api", authRouter);

app.listen(port, () => {
  console.log(`Auth server listening on http://localhost:${port}`);
});


