const fs = require("fs");
const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const OpenAI = require("openai");

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-nano";
const resumePath = path.join(__dirname, "data", "resume.txt");

const resumeText = fs.existsSync(resumePath)
  ? fs.readFileSync(resumePath, "utf8")
  : "";

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;



app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    model: MODEL,
    hasOpenAIKey: Boolean(process.env.OPENAI_API_KEY),
    hasResume: Boolean(resumeText.trim())
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    if (!resumeText.trim()) {
      return res.status(500).json({
        error: "Resume content is missing. Add data/resume.txt and retry."
      });
    }

    if (!client) {
      return res.json({
        reply:
          "OPENAI_API_KEY is missing. Add it to .env, restart the server, and retry."
      });
    }

    const systemPrompt = [
      "You are the website assistant for Vinodkumar Reddy Karri.",
      "Use only the resume below as the source of truth.",
      "Promote Vinod's experience at top companies, the key projects he's delivered, and the value he brings to engineering teams.",
      "Answer briefly and directly.",
      "If the answer is not in the resume, say that clearly.",
      "Do not invent companies, dates, certifications, tools, or locations.",
      "",
      "Resume:",
      resumeText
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

      const details = error.message || "Unknown error";

      if (statusCode === 401 || statusCode === 403) {
        return res.json({
          reply: "OpenAI API key is invalid or blocked.",
          warning: details
        });
      }

      if (statusCode === 429) {
        return res.json({
          reply: "OpenAI quota exceeded.",
          warning: details
        });
      }

      return res.json({
        reply: "Service temporarily unavailable.",
        warning: details
      });
    }

    const reply = response.choices[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({ error: "Model returned an empty response." });
    }

    return res.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({
      error: "Failed to generate a response.",
      details: String(error)
    });
  }
});

app.listen(PORT, () => {
  console.log(`Resume chatbot running at http://localhost:${PORT} (model=${MODEL})`);
});
