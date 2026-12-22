# AI Pulse

AI updates from official websites in one feed (Next.js App Router).

## Run
    cd ~/Desktop/ai-news-site
    npm install
    npm run dev
Then open http://localhost:3000. Stop with Ctrl+C.

Production: `npm run build && npm start`.

## Change sources
Edit `lib/ai-news/sources.ts`. A source marked "Unavailable" prints its reason in the terminal.

## Limits
- X posts are not included.
- Anthropic, Claude and Meta use sitemaps: titles come from the URL and dates mean "last modified".

## Email alerts
1. `cp .env.example .env.local`, then fill it in (Gmail needs an app password).
2. `npm run alerts -- --test` sends a test email.
3. `npm run alerts` checks every 10 minutes. The first run only records existing posts.

Alerts work only while this command is running and the Mac is awake.
Delete `.alerts-seen.json` to start again. Never commit `.env.local`.

## Dates
Sitemap sources show the publish date read from each article; if none is found, no date is shown.

## Version 2
Views: Home, Following (your topics), Bookmarks. Topics and bookmarks stay in this browser.
"Trending" counts names repeated in titles from the last 7 days; it is a simple count, not a judgement.

### AI summaries (optional)
Install Ollama, run `ollama pull llama3.2:3b`, copy the AI_ lines from `.env.example` into `.env.local`,
restart the site. Summaries can be wrong: check the article.

### n8n daily digest
1. Install Docker Desktop, then `docker compose up -d`
2. Open http://localhost:5678 and create the local owner account
3. New workflow → ⋯ menu → Import from file → `n8n/daily-digest.json`
4. In "Send email": add an SMTP credential (smtp.gmail.com, port 465, SSL, Gmail app password)
   and replace both addresses
5. With the site running, click "Execute workflow" once, then publish/activate it

The Mac must be awake and the site running at 8 AM. A post counts as sent once it passes the
duplicate check, even if the email step then fails.

## Web search

The Web search page answers questions about products that are not in your sources.
Add `OLLAMA_API_KEY` to `.env.local` (create it at https://ollama.com/settings/keys) and restart to search the whole web.
Without it, only Wikipedia, Hacker News and GitHub are searched.
The short answer uses the model in `AI_BASE_URL` and `AI_MODEL`. Your search text is sent to these search services.

## Chat

The round button at the bottom right opens a small chat. It uses `AI_BASE_URL` and `AI_MODEL`, and is given recent headlines from your feed. The chat is not saved.
# AIPlus
