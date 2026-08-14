# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The `karrigroup.com` marketing site for Karri Group, a pre-launch vendor building apps for the
Atlassian ecosystem (Jira, Confluence, Jira Service Management, Bitbucket, Trello). It's a small
static site served by a minimal Express backend, with an embedded support chatbot that answers
visitor questions using OpenAI, grounded on a single company knowledge file.

There is no build step, bundler, framework, or test suite — plain HTML/CSS/JS on the frontend, one
Node file on the backend.

## Commands

```bash
npm install       # install dependencies
npm run dev        # start with --watch (auto-restart on file changes) — use this while developing
npm start          # start without --watch (production)
```

No lint, test, or build commands exist in this repo. `cp .env.example .env` before first run and
set `OPENAI_API_KEY`; without it the server still starts and serves the site, but `/api/chat`
responds with a message telling the visitor the key is missing instead of calling OpenAI.

## Architecture

**`server.js`** is the entire backend: an Express app that serves `public/` as static files and
exposes two routes:
- `GET /api/health` — reports whether an OpenAI key and company info are configured (used by the
  frontend on load to show an "Online"/"No API key"/"Offline" status pill).
- `POST /api/chat` — the chatbot endpoint. Reads `data/company.txt` once at server startup into
  `companyInfoText`, builds a system prompt that embeds that text verbatim as the sole source of
  truth, appends the last 4 turns of client-sent `history` plus the new `message`, and calls
  `client.chat.completions.create`. Errors from OpenAI are caught and mapped to generic
  user-facing strings (never leaking raw provider error text, which can contain key fragments);
  the model, key presence, message-length limit (2000 chars), and rate limit (20 req/min/IP via
  `express-rate-limit`) are all enforced here.

**`data/company.txt`** is the chatbot's entire knowledge base — it is not a docs file, it's an LLM
input. The system prompt in `server.js` instructs the model to answer only from this file's
contents and explicitly forbids inventing pricing, customer names, install counts, or claiming
Marketplace-listed/live status for products that aren't yet published. When updating company
facts (product status, roadmap, contact info), edit this file — the model has no other source of
truth and no memory across requests (history is client-side only, replayed each call).

**`public/`** is served statically, no templating:
- `index.html` — single-page site (nav, hero, product/roadmap sections, contact) plus the chat
  widget markup.
- `app.js` — chat widget logic: toggles the widget open/closed, maintains an in-memory `history`
  array of `{role, content}` turns, POSTs to `/api/chat`, and calls `/api/health` on load to set
  the status pill.
- `nav.js` — unrelated to chat: mobile nav toggle and the click-to-open contact tooltip (also
  hover-based on desktop), plus outside-click/Escape handling for both.
- `style.css` — all visual styling (single stylesheet, no preprocessor).
- `privacy.html`, `terms.html` — static legal pages describing this project's actual data
  practices (OpenAI is sent chat messages; nothing is persisted server-side beyond brief host-level
  request logs). Keep these consistent with reality if data handling changes.

## Key conventions

- **Company facts live in `data/company.txt`, not in code or prompts.** Don't hardcode product
  claims, pricing, or status into `server.js` — extend the knowledge file instead, and keep it
  free of anything not true yet (this repo is pre-launch, so "live on the Marketplace" is
  currently false for every product).
- **Never log or surface raw OpenAI error objects to the client** — `server.js` already maps
  known status codes (401/403 → invalid key, 429 → quota) to safe generic messages; follow that
  pattern for any new provider-facing error handling.
- Security headers (CSP, HSTS in production), HTTPS redirect, and rate limiting are configured in
  `server.js` via `helmet`, `trust proxy`, and `express-rate-limit` — if you add new frontend
  assets or external resources, update the CSP `directives` accordingly rather than loosening
  `defaultSrc`.
- Deployment target is any Node host (Render/Railway/Fly.io style): build = `npm install`, start =
  `npm start`, with `OPENAI_API_KEY` and `NODE_ENV=production` set as env vars.
