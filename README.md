# KarriGroup Resume Chatbot

This project creates a website chatbot for `karrigroup.com` that answers questions based on Vinod's resume.

## What it does

- Loads resume content from `data/resume.txt`
- Sends resume + conversation context to OpenAI for end-to-end NLP
- Uses a faster default model (`gpt-4.1-nano`) for lower latency
- Provides a responsive web chat interface

## Project structure

- `server.js`: Express server + OpenAI chat endpoint
- `data/resume.txt`: Resume knowledge source
- `public/index.html`: Chat UI
- `public/style.css`: Visual theme
- `public/app.js`: Frontend chat logic

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Create env file:

```bash
cp .env.example .env
```

3. Edit `.env` and add your key:

```bash
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4.1-nano
PORT=3000
```

4. Start:

```bash
npm run dev
```

5. Open:

`http://localhost:3000`

## Update resume source

If your resume changes, re-extract the DOCX into `data/resume.txt`:

```bash
textutil -convert txt -stdout "/Users/vinod/Downloads/Vinod_Resume_halvik (1).docx" > data/resume.txt
```

## Deploy and connect `karrigroup.com`

Any Node-friendly host works (Render, Railway, Fly.io, etc). The fastest path:

1. Push this project to GitHub.
2. Create a new web service on your hosting platform from that repo.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variable `OPENAI_API_KEY`.
6. In host dashboard, add custom domain `karrigroup.com`.
7. Update DNS where you bought the domain:
   - Add the `A` or `CNAME` records provided by your host.
   - Add `www` as a CNAME to the same target if you want `www.karrigroup.com`.

After DNS propagation, your domain will serve this chatbot site.
