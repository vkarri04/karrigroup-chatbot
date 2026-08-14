const fs = require("fs");
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const dotenv = require("dotenv");
const OpenAI = require("openai");

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-nano";
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const MAX_MESSAGE_LENGTH = 2000;
const companyInfoPath = path.join(__dirname, "data", "company.txt");

const companyInfoText = fs.existsSync(companyInfoPath)
  ? fs.readFileSync(companyInfoPath, "utf8")
  : "";

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Hosting platforms (Render, Railway, Fly.io, etc.) sit behind a proxy that
// terminates TLS, so req.secure and req.ip need the forwarded headers.
app.set("trust proxy", 1);

if (IS_PRODUCTION) {
  app.use((req, res, next) => {
    if (!req.secure) {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }
    next();
  });
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'self'"]
      }
    },
    hsts: IS_PRODUCTION ? { maxAge: 15552000, includeSubDomains: true } : false
  })
);

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages. Please wait a moment and try again." }
});

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    model: MODEL,
    hasOpenAIKey: Boolean(process.env.OPENAI_API_KEY),
    hasCompanyInfo: Boolean(companyInfoText.trim())
  });
});

app.post("/api/chat", chatLimiter, async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`
      });
    }

    if (!companyInfoText.trim()) {
      return res.status(500).json({
        error: "Company info is missing. Add data/company.txt and retry."
      });
    }

    if (!client) {
      return res.json({
        reply:
          "OPENAI_API_KEY is missing. Add it to .env, restart the server, and retry."
      });
    }

    const systemPrompt = [
      "You are the website assistant for Karri Group, a vendor building apps for the Atlassian ecosystem (Jira, Confluence, Jira Service Management, Bitbucket, Trello).",
      "Use only the company information below as the source of truth.",
      "Answer briefly and directly, in a helpful, professional tone.",
      "If the answer is not in the company information, say that clearly instead of guessing.",
      "Do not invent product names, pricing, release dates, customer names, or install counts.",
      "Do not share personal information about any individual.",
      "",
      "Company information:",
      companyInfoText
    ].join("\n");

    const messages = [
      { role: "system", content: systemPrompt },
      ...history.slice(-4).map(msg => ({
        role: msg.role === "assistant" ? "assistant" : "user",
        content: msg.content
      })),
      { role: "user", content: message }
    ];

    let response;
    try {
      response = await client.chat.completions.create({
        model: MODEL,
        messages: messages,
        temperature: 0.1,
        max_tokens: 220
      });
    } catch (error) {
      const statusCode =
        error && typeof error === "object" && "status" in error
          ? Number(error.status)
          : 500;

      // Log full detail server-side only — the raw message can include
      // fragments of the API key or other provider-internal detail that
      // shouldn't reach the browser.
      console.error("OpenAI request failed:", error.message || error);

      if (statusCode === 401 || statusCode === 403) {
        return res.json({ reply: "OpenAI API key is invalid or blocked." });
      }

      if (statusCode === 429) {
        return res.json({ reply: "OpenAI quota exceeded." });
      }

      return res.json({ reply: "Service temporarily unavailable." });
    }

    const reply = response.choices[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({ error: "Model returned an empty response." });
    }

    return res.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({
      error: "Failed to generate a response."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Karri Group site running at http://localhost:${PORT} (model=${MODEL})`);
});
