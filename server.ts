import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";
const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Simple sliding-window in-memory rate limiter for AI endpoints with bounded memory
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(ip: string, maxRequests = 40, windowMs = 60_000): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, times] of rateBuckets.entries()) {
      const valid = times.filter((t) => now - t < windowMs);
      if (valid.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, valid);
    }
  }
  const recent = (rateBuckets.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= maxRequests) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return true;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

function handleGeminiError(res: express.Response, err: unknown) {
  const message = err instanceof Error ? err.message : "AI service error";
  const status = (err as { status?: number })?.status;
  if (message.includes("GEMINI_API_KEY")) {
    return res.status(503).json({
      error: "AI key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
      code: "MISSING_API_KEY",
    });
  }
  if (status === 429) {
    return res.status(429).json({
      error: "AI rate limit reached. Please wait a moment and try again, or continue manually.",
      code: "RATE_LIMITED",
    });
  }
  if (status === 400 || status === 403) {
    return res.status(status).json({
      error: "AI request could not be completed. Check your API key in Settings > Secrets.",
      code: "API_KEY_OR_REQUEST_ERROR",
    });
  }
  return res.status(502).json({
    error: `AI service temporarily unavailable: ${message}`,
    code: "UPSTREAM_ERROR",
  });
}

function parseJsonSafe<T>(text: string | undefined, fallbackMsg: string): T {
  if (!text) {
    throw new Error(fallbackMsg);
  }
  const cleaned = text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned) as T;
}

function sanitizeImageData(imageBase64?: string, mimeType?: string) {
  if (!imageBase64 || !mimeType) return null;
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return null;
  }
  const stripped = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
  if (!stripped || stripped.length > 8_000_000) {
    return null;
  }
  return { inlineData: { data: stripped, mimeType } };
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Security headers for API and static responses
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=(self)");
    next();
  });

  app.use(express.json({ limit: "12mb" }));

  // Rate limit middleware for /api/gemini/*
  app.use("/api/gemini", (req, res, next) => {
    const ip = req.ip || "unknown";
    if (!checkRateLimit(ip)) {
      return res.status(429).json({
        error: "Too many AI requests. Please wait a few seconds.",
        code: "CLIENT_RATE_LIMITED",
      });
    }
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  // 1. Autofill + Privacy PII bounding-box detection
  app.post("/api/gemini/analyze-image", async (req, res) => {
    try {
      const { imageBase64, mimeType, reportType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        reportType?: string;
      };
      const imagePart = sanitizeImageData(imageBase64, mimeType);
      if (!imagePart) {
        return res.status(400).json({ error: "Valid JPEG, PNG, or WebP image (<= 6MB) is required." });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: {
            parts: [
              imagePart,
              {
                text: `Analyze this ${reportType === "found" ? "found" : "lost"} item photo for a Lost & Found intake form.
1. Extract structured attributes accurately. Use one of these exact category values: "id_card", "phone", "wallet", "book", "bag", "keys", "accessories", "other".
2. Detect ANY sensitive personal information visible in the image: full names, student/employee ID numbers, phone numbers, email addresses, human faces, bank/credit card numbers, license plates, or barcodes/QR codes.
Return normalized bounding boxes in [0, 1000] scale (ymin, xmin, ymax, xmax) for every sensitive region found so we can blur them before public display. If none are visible, return an empty array.`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                brand: { type: Type.STRING },
                color: { type: Type.STRING },
                material: { type: Type.STRING },
                condition: { type: Type.STRING },
                distinguishingMarks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                visibleText: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                sensitiveRegions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      ymin: { type: Type.NUMBER },
                      xmin: { type: Type.NUMBER },
                      ymax: { type: Type.NUMBER },
                      xmax: { type: Type.NUMBER },
                    },
                    required: ["label", "ymin", "xmin", "ymax", "xmax"],
                  },
                },
              },
              required: [
                "category",
                "brand",
                "color",
                "material",
                "condition",
                "distinguishingMarks",
                "visibleText",
                "title",
                "description",
                "sensitiveRegions",
              ],
            },
          },
        })
      );

      const parsed = parseJsonSafe<Record<string, unknown>>(
        response.text,
        "Empty analysis returned from Gemini"
      );
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. Suggest secret verification questions from owner description
  app.post("/api/gemini/suggest-questions", async (req, res) => {
    try {
      const { title, description, category, distinguishingMarks } = req.body as {
        title?: string;
        description?: string;
        category?: string;
        distinguishingMarks?: string[];
      };
      if (!title && !description) {
        return res.status(400).json({ error: "Provide an item title or description first." });
      }
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `You are helping an owner create 3 secret ownership verification questions for a Lost & Found report.
Item: ${String(title || "").slice(0, 120)}
Category: ${String(category || "other").slice(0, 40)}
Description: ${String(description || "").slice(0, 800)}
Marks: ${(distinguishingMarks || []).slice(0, 8).join(", ")}

Generate 3 specific questions the owner can answer privately right now that a random stranger wouldn't guess, without revealing the answer in the question itself (e.g. "What sticker or mark is on the inside flap?", "What color is the inner lining or case?").`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: ["question", "hint"],
                  },
                },
              },
              required: ["questions"],
            },
          },
        })
      );
      res.json(parseJsonSafe(response.text, "Failed to suggest questions"));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3. Clean up voice transcript into structured fields
  app.post("/api/gemini/clean-transcript", async (req, res) => {
    try {
      const { transcript, language } = req.body as { transcript?: string; language?: string };
      if (!transcript || transcript.trim().length < 2) {
        return res.status(400).json({ error: "Voice transcript is empty." });
      }
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Clean and structure this spoken Lost & Found report (spoken language code: ${String(language || "en-IN").slice(0, 16)}).
Raw speech transcript: "${transcript.slice(0, 1000)}"
Return clean, concise English + original-meaning fields:
- title (short, clear item title)
- description (clean, grammatical description preserving all details; if spoken in Hindi/Telugu, translate accurately to English while noting key local terms)
- category (one of: "id_card", "phone", "wallet", "book", "bag", "keys", "accessories", "other")
- brand (if mentioned, else "")
- color (if mentioned, else "")
- zoneName (best match from: "Main Gate", "Library", "Canteen", "Auditorium", "Parking", "Student Union", or "")`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                brand: { type: Type.STRING },
                color: { type: Type.STRING },
                zoneName: { type: Type.STRING },
              },
              required: ["title", "description", "category", "brand", "color", "zoneName"],
            },
          },
        })
      );
      res.json(parseJsonSafe(response.text, "Failed to structure transcript"));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4. Translate text for cross-language matching and chat
  app.post("/api/gemini/translate", async (req, res) => {
    try {
      const { text, targetLanguage } = req.body as { text?: string; targetLanguage?: string };
      if (typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Text to translate is required." });
      }
      if (targetLanguage && !["en", "hi", "te"].includes(targetLanguage)) {
        return res.status(400).json({ error: "Unsupported target language." });
      }
      const langLabel =
        targetLanguage === "hi"
          ? "Hindi (हिन्दी)"
          : targetLanguage === "te"
          ? "Telugu (తెలుగు)"
          : "English";
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Translate the following message naturally into ${langLabel}, preserving tone and item details. Do not unmask any "[hidden for privacy]" placeholders.\nMessage: "${text.slice(0, 1200)}"`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translatedText: { type: Type.STRING },
                detectedLanguage: { type: Type.STRING },
              },
              required: ["translatedText", "detectedLanguage"],
            },
          },
        })
      );
      res.json(parseJsonSafe(response.text, "Translation failed"));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 5. Stage 2 AI Vision + Details Matching (top 3-5 candidates)
  app.post("/api/gemini/match-items", async (req, res) => {
    try {
      const { lostItem, candidates } = req.body as {
        lostItem?: {
          id: string;
          title: string;
          description: string;
          category: string;
          brand: string;
          color: string;
          material: string;
          distinguishingMarks: string[];
          zoneName: string;
          timestamp: string;
          imageBase64?: string;
          mimeType?: string;
        };
        candidates?: Array<{
          id: string;
          title: string;
          description: string;
          category: string;
          brand: string;
          color: string;
          material: string;
          distinguishingMarks: string[];
          zoneName: string;
          timestamp: string;
          imageBase64?: string;
          mimeType?: string;
        }>;
      };

      if (!lostItem || !Array.isArray(candidates) || candidates.length === 0) {
        return res.status(400).json({ error: "Lost item and at least one candidate are required." });
      }

      const topCandidates = candidates.slice(0, 5);
      const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];

      parts.push({
        text: `You are the FindIt AI Matching Agent. Compare the LOST item below against each FOUND candidate (considering visual evidence in images if provided, brand, color, material, distinguishing marks, and descriptions across any language).
Pay close attention to near-duplicates (e.g. two black wallets with different stitching, leather texture, or wear marks). Be strict and honest!

LOST ITEM (${lostItem.id}):
Title: ${lostItem.title}
Category: ${lostItem.category}
Brand: ${lostItem.brand} | Color: ${lostItem.color} | Material: ${lostItem.material}
Marks: ${(lostItem.distinguishingMarks || []).join("; ")}
Zone: ${lostItem.zoneName} | Time: ${lostItem.timestamp}
Description: ${lostItem.description}`,
      });

      const lostImg = sanitizeImageData(lostItem.imageBase64, lostItem.mimeType);
      if (lostImg) {
        parts.push({ text: `Photo of LOST ITEM (${lostItem.id}):` });
        parts.push(lostImg);
      }

      for (const cand of topCandidates) {
        parts.push({
          text: `FOUND CANDIDATE (${cand.id}):
Title: ${cand.title}
Category: ${cand.category}
Brand: ${cand.brand} | Color: ${cand.color} | Material: ${cand.material}
Marks: ${(cand.distinguishingMarks || []).join("; ")}
Zone: ${cand.zoneName} | Time: ${cand.timestamp}
Description: ${cand.description}`,
        });
        const candImg = sanitizeImageData(cand.imageBase64, cand.mimeType);
        if (candImg) {
          parts.push({ text: `Photo of FOUND CANDIDATE (${cand.id}):` });
          parts.push(candImg);
        }
      }

      parts.push({
        text: `Evaluate EVERY candidate ID listed above and return JSON with an "evaluations" array.`,
      });

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                evaluations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      candidateId: { type: Type.STRING },
                      same_item_probability: { type: Type.NUMBER },
                      matching_features: { type: Type.ARRAY, items: { type: Type.STRING } },
                      conflicting_features: { type: Type.ARRAY, items: { type: Type.STRING } },
                      distinguishing_marks: { type: Type.ARRAY, items: { type: Type.STRING } },
                      reasoning: { type: Type.STRING },
                    },
                    required: [
                      "candidateId",
                      "same_item_probability",
                      "matching_features",
                      "conflicting_features",
                      "distinguishing_marks",
                      "reasoning",
                    ],
                  },
                },
              },
              required: ["evaluations"],
            },
          },
        })
      );

      res.json(parseJsonSafe(response.text, "Matching failed"));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 6. Two-way verification: generate Step B owner questions OR semantically evaluate answers
  app.post("/api/gemini/verify-questions", async (req, res) => {
    try {
      const { mode, foundItem, pairs } = req.body as {
        mode?: "generate_owner_questions" | "evaluate_answers";
        foundItem?: {
          title: string;
          description: string;
          hiddenDetails: string;
          distinguishingMarks: string[];
          imageBase64?: string;
          mimeType?: string;
        };
        pairs?: Array<{
          question: string;
          expectedAnswer: string;
          submittedAnswer: string;
        }>;
      };

      const ai = getGeminiClient();

      if (mode === "generate_owner_questions") {
        if (!foundItem) {
          return res.status(400).json({ error: "Found item details are required." });
        }
        const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [
          {
            text: `You are the FindIt Verification Agent. Based on this FOUND item's private hidden details (known only to the finder) and photo, generate 2-3 specific ownership challenge questions that ONLY the true owner could answer—without giving away the answer in the question text.
Found item title: ${foundItem.title}
Public description: ${foundItem.description}
Finder's PRIVATE hidden details: ${foundItem.hiddenDetails || "No extra private notes provided; use fine visual details."}
Marks: ${(foundItem.distinguishingMarks || []).join("; ")}`,
          },
        ];
        const img = sanitizeImageData(foundItem.imageBase64, foundItem.mimeType);
        if (img) parts.push(img);

        const response = await withRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: { parts },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        question: { type: Type.STRING },
                        expectedConcept: { type: Type.STRING },
                      },
                      required: ["question", "expectedConcept"],
                    },
                  },
                },
                required: ["questions"],
              },
            },
          })
        );
        return res.json(parseJsonSafe(response.text, "Failed to generate owner questions"));
      }

      if (mode === "evaluate_answers") {
        if (!Array.isArray(pairs) || pairs.length === 0) {
          return res.status(400).json({ error: "Answer pairs are required." });
        }
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: `You are the FindIt Verification Agent. Evaluate whether the submitted answers semantically match the expected ground-truth answers for ownership verification.
Tolerate minor spelling errors, phrasing differences, synonyms, and translations (English/Hindi/Telugu), but reject vague guesses or contradictions.
Score each question 0-100 and compute an overallScore 0-100. Set passed = true only if overallScore >= 70.

Question/Answer pairs:
${pairs
  .slice(0, 5)
  .map(
    (p, idx) =>
      `Q${idx + 1}: ${p.question}\nExpected truth: ${p.expectedAnswer}\nSubmitted answer: ${p.submittedAnswer}`
  )
  .join("\n\n")}`,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  results: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        question: { type: Type.STRING },
                        score: { type: Type.NUMBER },
                        matchReason: { type: Type.STRING },
                      },
                      required: ["question", "score", "matchReason"],
                    },
                  },
                  overallScore: { type: Type.NUMBER },
                  passed: { type: Type.BOOLEAN },
                  summary: { type: Type.STRING },
                },
                required: ["results", "overallScore", "passed", "summary"],
              },
            },
          })
        );
        return res.json(parseJsonSafe(response.text, "Failed to evaluate verification answers"));
      }

      return res.status(400).json({ error: "Invalid verification mode." });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`FindIt server running on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
