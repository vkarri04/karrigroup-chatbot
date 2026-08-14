# Karri Group Website

This project is the `karrigroup.com` marketing site: a pre-launch vendor site for Karri Group, a company
building apps and integrations for the Atlassian ecosystem (Jira, Confluence, Jira Service Management,
Bitbucket, Trello). It includes a support chatbot that answers visitor questions grounded on company
information.

## What it does

- Loads company info from `data/company.txt`
- Sends that info + conversation context to OpenAI for end-to-end NLP
- Uses a faster default model (`gpt-4.1-nano`) for lower latency
- Provides a responsive marketing site with an embedded chat widget

## Project structure

- `server.js`: Express server + OpenAI chat endpoint
- `data/company.txt`: Company knowledge source for the chatbot
- `public/index.html`: Site + chat UI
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

## Update company info

Edit `data/company.txt` as the company evolves (new products, launch status, contact details). The
chatbot only answers using what's in that file, so keep it accurate and avoid claims (product names,
pricing, customer counts) that aren't true yet.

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

After DNS propagation, your domain will serve this site.
