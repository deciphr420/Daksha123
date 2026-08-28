# ScribeAid — Deploy Guide

Two pieces: a **backend** (holds your API key, does OCR + AI rewrite) and a **frontend** (the page people use). Deploy both, then point the frontend at the backend.

## 1. Get an Anthropic API key
Sign up at https://console.anthropic.com, create an API key, copy it somewhere safe.

## 2. Deploy the backend (Render.com — free tier)
1. Push the `backend/` folder to a GitHub repo (or the whole `scribeaid-app` folder).
2. Go to https://render.com → New → Web Service → connect your repo.
3. Set **Root Directory** to `backend`.
4. Build command: `npm install`
5. Start command: `npm start`
6. Under Environment, add `ANTHROPIC_API_KEY` = your key.
7. Deploy. Copy the URL Render gives you (e.g. `https://scribeaid-backend.onrender.com`).
8. Visit `<that-url>/health` — you should see `{"ok":true}`.

*(Railway or Fly.io work the same way if you prefer those.)*

## 3. Point the frontend at your backend
Open `frontend/index.html`, find this line near the top of the `<script>`:
```js
const API_BASE_URL = "https://YOUR-BACKEND-URL.onrender.com";
```
Replace it with your real Render URL from step 2.

## 4. Deploy the frontend (Vercel or Netlify — free)
**Netlify (drag-and-drop, easiest):**
1. Go to https://app.netlify.com/drop
2. Drag the `frontend` folder onto the page.
3. You get a live URL immediately (e.g. `https://scribeaid.netlify.app`) — that's the link you post.

**Vercel (if you prefer):**
1. `npm i -g vercel` → run `vercel` inside the `frontend` folder → follow prompts.

## 5. Test it for real
- Open the frontend URL on your phone.
- Take a photo of a real flyer/bill/notice (angled, real lighting — not a clean scan).
- Confirm OCR reads it and the rewrite comes back correctly.
- Try "Add to Home Screen" on iOS/Android — it should install like an app.

## 6. Before sharing widely
- The backend has a basic 20-scans-per-IP-per-day limiter built in (`server.js`) — raise/lower `DAILY_LIMIT` as needed.
- Nothing is stored server-side — images and text are processed in memory and discarded after the response.
- Consider adding a short disclaimer users must acknowledge for medical/legal documents before their first use.
