# FindIt — Privacy-First Lost & Found Platform

FindIt is a Lost & Found web application built for campuses, public spaces, and large events. It connects lost-item reports with found-item submissions using multimodal Gemini AI, automatic personal-information redaction, two-way ownership verification, anonymous cross-tab chat, Leaflet + OpenStreetMap geospatial tools, and QR/OTP-verified physical handovers.

---

## Architecture

### Folder Structure
- `/server.ts` — Express server + Vite dev middleware + `/api/gemini/*` server-side proxy endpoints (`gemini-4-hydrogen`), security headers, input validation, and bounded sliding-window rate limiting.
- `/src/agents/` — Five named agent modules with live step-by-step activity logging:
  1. `intakeAgent.ts` (**Intake Agent**): Image validation/compression, Gemini trait autofill, PII bounding-box detection & canvas blurring, voice transcript cleanup, and cross-language translation.
  2. `matchingAgent.ts` (**Matching Agent**): Stage 1 deterministic filtering (category, 72h window, Haversine distance, token overlap) + Stage 2 multimodal Gemini comparison with honest fallback to text-only matching.
  3. `verificationAgent.ts` (**Verification Agent**): Step A/B semantic answer evaluation (70% pass threshold), 3-attempt cap, suspicious-activity flagging, and Help Desk escalation.
  4. `notificationAgent.ts` (**Notification Agent**): In-app alert bell + toasts, Browser Notification API support, and outbound Email Preview generation.
  5. `handoverAgent.ts` (**Handover Agent**): Safe handover scheduling, 6-digit OTP + QR payload generation, and strict physical collection gate before marking items `Returned`.
- `/src/services/` — Clean service modules (`gemini.ts`, `matching.ts`, `verification.ts`, `notifications.ts`, `handover.ts`, `storage.ts`) backed by `localStorage` + `BroadcastChannel` for real-time cross-tab demos and easy backend replacement.
- `/src/components/` — Reusable UI modules (`Navbar`, `CampusMap`, `PrivacyImage`, `ScoreRing`, `VerificationFlow`, `MatchChat`, `HandoverScheduler`, `AgentActivityPanel`, `VoiceInputButton`, `HelpDeskCard`, `DemoRunnerModal`, `ErrorBoundary`).
- `/src/pages/` — Code-split views (`LandingPage`, `ReportFormPage`, `MyReportsPage`, `MatchDetailPage`, `MapPage`, `NotificationsPage`, `HelpDeskPage`, `AdminPage`).
- `/src/i18n/` — Dictionary for English (`en`), Hindi (`hi`), and Telugu (`te`).
- `/src/utils/` — Geospatial (`geo.ts`), PII redaction & masking (`privacy.ts`), and image compression (`image.ts`).
- `/src/tests/` — Automated Vitest unit and integration test suite.

---

## AI Prompts & Structured JSON Schemas

Every Gemini API call uses `responseMimeType: "application/json"` with strict `responseSchema` contracts on `gemini-4-hydrogen`:
1. **`/api/gemini/analyze-image`**: Extracts `category`, `brand`, `color`, `material`, `condition`, `distinguishingMarks[]`, `visibleText`, `title`, `description`, and normalized `[0–1000]` `sensitiveRegions[]` (`ymin, xmin, ymax, xmax`) for names, ID numbers, phone numbers, faces, card numbers, and barcodes.
2. **`/api/gemini/suggest-questions`**: Generates 3 specific ownership challenge questions from an owner's item details without leaking answers.
3. **`/api/gemini/clean-transcript`**: Cleans spoken `en-IN` / `hi-IN` / `te-IN` Web Speech transcripts into structured form fields.
4. **`/api/gemini/translate`**: Translates chat messages and non-English descriptions while preserving `[hidden for privacy]` masks.
5. **`/api/gemini/match-items`**: Evaluates top 3–5 Stage 1 candidates multimodally and returns `{ same_item_probability, matching_features[], conflicting_features[], distinguishing_marks[], reasoning }`.
6. **`/api/gemini/verify-questions`**: Generates owner challenge questions from a finder's private notes (`generate_owner_questions`) and semantically evaluates verification answers (`evaluate_answers`).

---

## Privacy & Security Handling

- **Zero Client API Keys**: `GEMINI_API_KEY` stays strictly in `server.ts`.
- **Canvas PII Redaction**: Before any photo enters public views or `localStorage`, sensitive bounding boxes returned by Gemini are blurred directly on an HTML5 `<canvas>` and tagged with `"Privacy Shield active"`.
- **Role-Based Anonymity**: Owners and Finders appear solely as anonymous aliases (`Owner #A7F2`, `Finder #K91D`). Only Help Desk Staff can inspect real names, phones, and emails.
- **Chat Masking & Moderation**: Phone numbers and email addresses typed into chat are replaced automatically with `[hidden for privacy]`. Users can report/block or move chat to Help Desk staff.

---

## Known Limitations

- Persistence currently uses browser `localStorage` and `BroadcastChannel` for zero-setup hackathon portability; replacing `/src/services/storage.ts` connects directly to a multi-user database.
- Voice input relies on the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), best supported in Chromium-based browsers.

---

## Scripts

- `npm run dev` — Start Express + Vite dev server on port 3000
- `npm test` — Run automated Vitest unit & integration test suite
- `npm run lint` — Run strict TypeScript typechecking (`tsc --noEmit`)
- `npm run build` — Build production client bundle
