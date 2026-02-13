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

function extractResponseText(response) {
  if (typeof response.output_text === "string" && response.output_text.trim()) {
    return response.output_text.trim();
  }

  const parts = [];
  for (const output of response.output || []) {
    for (const content of output.content || []) {
      if (content.type === "output_text" && content.text) {
        parts.push(content.text);
      }
    }
  }
  return parts.join("\n").trim();
}

function buildOpenAIHistory(history) {
  return history
    .slice(-4)
    .filter((item) => item && typeof item.content === "string")
    .map((item) => {
      const role = item.role === "assistant" ? "assistant" : "user";
      const contentType = role === "assistant" ? "output_text" : "input_text";
      return {
        role,
        content: [{ type: contentType, text: item.content }]
      };
    });
}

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
      "Answer briefly and directly.",
      "If the answer is not in the resume, say that clearly.",
      "Do not invent companies, dates, certifications, tools, or locations.",
      "",
      "Resume:",
      resumeText
    ].join("\n");

    const input = [
      {
        role: "system",
        content: [{ type: "input_text", text: systemPrompt }]
      },
      ...buildOpenAIHistory(history),
      {
        role: "user",
        content: [{ type: "input_text", text: message }]
      }
    ];

    let response;
    try {
      response = await client.responses.create({
        model: MODEL,
        temperature: 0.1,
        max_output_tokens: 220,
        input
      });
    } catch (error) {
      const statusCode =
        error && typeof error === "object" && "status" in error
          ? Number(error.status)
          : 0;
      const details =
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : String(error);

      if (statusCode === 401 || statusCode === 403) {
        return res.json({
          reply:
            "OpenAI API key is invalid or blocked for this request. Check your API key and project permissions.",
          warning: details
        });
      }

      if (statusCode === 429) {
        return res.json({
          reply:
            "OpenAI quota is exceeded. Add billing/credits in OpenAI Platform to continue AI answers.",
          warning: details
        });
      }

      if (statusCode === 500 || statusCode === 502 || statusCode === 503) {
        return res.json({
          reply:
            "OpenAI service is temporarily unavailable. Please retry in a few moments.",
          warning: details
        });
      }

      throw error;
    }

    const reply = extractResponseText(response);
    if (!reply) {
      return res.status(502).json({ error: "Model returned an empty response." });
    }

    return res.json({ reply });
  } catch (error) {
    const details =
      error && typeof error === "object" && "message" in error
        ? String(error.message)
        : String(error);

    return res.status(500).json({
      error: "Failed to generate a response.",
      details
    });
  }
});

app.listen(PORT, () => {
  console.log(`Resume chatbot running at http://localhost:${PORT} (model=${MODEL})`);
});
