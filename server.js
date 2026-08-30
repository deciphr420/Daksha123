import express from "express";
import cors from "cors";
import multer from "multer";
import Tesseract from "tesseract.js";

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.warn("WARNING: ANTHROPIC_API_KEY is not set. /simplify will fail until it is.");
}

const usage = new Map();
const DAILY_LIMIT = 20;
function checkLimit(req, res, next) {
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
  const today = new Date().toDateString();
  const key = `${ip}-${today}`;
  const count = usage.get(key) || 0;
  if (count >= DAILY_LIMIT) {
    return res.status(429).json({ error: "Daily scan limit reached. Please try again tomorrow." });
  }
  usage.set(key, count + 1);
  next();
}

app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.path} at ${new Date().toISOString()}`);
  next();
});

app.get("/health", (req, res) => res.json({ ok: true }));

app.post("/ocr", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded." });
    const { data } = await Tesseract.recognize(req.file.buffer, "eng");
    const text = (data.text || "").trim();
    if (!text || text.length < 5) {
      return res.status(422).json({ error: "Could not find readable text in that photo." });
    }
    res.json({ text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "OCR failed." });
  }
});

app.post("/simplify", checkLimit, async (req, res) => {
  try {
    const { text, language, level } = req.body;
    if (!text || text.trim().length < 5) {
      return res.status(400).json({ error: "No text provided." });
    }
    if (!ANTHROPIC_API_KEY) {
      return res.status(500).json({ error: "Server is not configured with an API key." });
    }

    const levelInstruction = {
      "5th-grade": "a 5th-grade reading level: short sentences (under 12 words), everyday words, no jargon at all",
      "8th-grade": "an 8th-grade reading level: clear short sentences and common words, minimal jargon",
      "plain-adult": "plain adult English: keep it natural but strip out all jargon, legalese, and technical terms, explaining anything essential in parentheses",
    }[level] || "a 5th-grade reading level";

    const rawLang = (language || "").trim();
    const lang = rawLang.length > 0
      ? rawLang
      : "the same language as the original, in simple everyday words";

    const systemPrompt = `You rewrite confusing real-world documents (medical flyers, utility bills, legal notices, government letters) into text that is easy for elderly people or non-native speakers to understand.

Rules:
- Rewrite at ${levelInstruction}.
- Write the final output in ${lang}.
- Organize the output as short sections with a bold heading and bullet points under each, covering: what this document IS, what it means for the reader, any DEADLINES or amounts owed, and what ACTION (if any) the reader needs to take.
- If something in the original is unclear or a number/date looks garbled from scanning, say so plainly rather than guessing.
- Never invent information that is not in the original text.
- Output ONLY clean HTML using <h3> for section headings and <ul><li> for bullet points. No markdown, no code fences, no <html> or <body> tags, nothing else.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [
          { role: "user", content: `Here is the text read from a photo of a document:\n\n"""\n${text}\n"""` },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Anthropic API error:", errBody);
      return res.status(502).json({ error: "The simplification service failed. Please try again." });
    }

    const result = await response.json();
    const block = (result.content || []).find((b) => b.type === "text");
    let html = block ? block.text : "";
    html = html.replace(/```html|```/g, "").trim();

    res.json({ html });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Simplification failed." });
  }
});

app.post("/ask", checkLimit, async (req, res) => {
  try {
    const { question, language, level, context } = req.body;
    if (!question || question.trim().length < 2) {
      return res.status(400).json({ error: "Please type a question or topic first." });
    }
    if (!ANTHROPIC_API_KEY) {
      return res.status(500).json({ error: "Server is not configured with an API key." });
    }

    const levelInstruction = {
      "5th-grade": "a 5th-grade reading level: short sentences (under 12 words), everyday words, no jargon at all",
      "8th-grade": "an 8th-grade reading level: clear short sentences and common words, minimal jargon",
      "plain-adult": "plain adult English: keep it natural but strip out all jargon and technical terms, explaining anything essential in parentheses",
    }[level] || "a 5th-grade reading level";

    const rawLang = (language || "").trim();
    const lang = rawLang.length > 0 && rawLang !== "Same language, simpler words"
      ? rawLang
      : "English";

    const hasContext = context && context.trim().length > 5;

    const systemPrompt = hasContext
      ? `You answer follow-up questions about a specific document the person already scanned. You are given the original scanned text as context. Answer the person's question using only what's actually in that document — if the answer isn't in the document, say so plainly rather than guessing.

Rules:
- Explain at ${levelInstruction}.
- Write the final output in ${lang}.
- Keep the answer focused and short.
- If the question can't be answered from the document, say that clearly and suggest they contact the issuing office/professional.
- Output ONLY clean HTML using <p> paragraphs, or <ul><li> for lists if helpful. No markdown, no code fences, no <html> or <body> tags, nothing else.`
      : `You explain topics and answer questions in very clear, simple language for people who may be elderly, non-native speakers, or unfamiliar with the subject.

Rules:
- Explain at ${levelInstruction}.
- Write the final output in ${lang}.
- Keep the explanation focused and not too long — a few short sections at most.
- Use a friendly, patient tone, like explaining to someone you care about.
- If the topic could relate to medical, legal, or financial decisions, gently note that a professional should be consulted for anything specific to their situation.
- Output ONLY clean HTML using <h3> for section headings (only if needed) and <ul><li> for bullet points where helpful, or plain <p> paragraphs. No markdown, no code fences, no <html> or <body> tags, nothing else.`;

    const userContent = hasContext
      ? `Document text:\n"""\n${context}\n"""\n\nQuestion about this document: ${question}`
      : question;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [
          { role: "user", content: userContent },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Anthropic API error (ask):", errBody);
      return res.status(502).json({ error: "The explanation service failed. Please try again." });
    }

    const result = await response.json();
    const block = (result.content || []).find((b) => b.type === "text");
    let html = block ? block.text : "";
    html = html.replace(/```html|```/g, "").trim();

    res.json({ html });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Explanation failed." });
  }
});

app.listen(PORT, () => console.log(`Deciphr backend running on port ${PORT}`));
