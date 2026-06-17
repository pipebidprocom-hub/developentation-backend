# Developentation Backend (v1)

This is the v1 backend for Developentation: prompt → AI generates a website → publish to a live subdomain. Built with Node.js, Express, Supabase (auth + database), and the Claude API.

## What this does

- Lets a logged-in user submit a text prompt describing a website
- Sends that prompt to Claude, which returns a complete, ready-to-render HTML site
- Saves the result to the user's account
- Lets the user publish it, assigning it a subdomain that serves the live site

## What this does NOT do yet (intentionally out of v1 scope)

- Chat-based editing of an existing site (v1 only supports full regeneration from a new prompt)
- Multi-page sites (v1 generates a single-page site per project)
- Custom domains (only `subdomain.yourdomain.com` style URLs)
- Billing / pricing tiers
- Native mobile apps (a completely separate system — see project notes)

---

## 1. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. In your project dashboard, go to **SQL Editor → New query**.
3. Paste in the entire contents of `supabase-schema.sql` (included in this folder) and run it. This creates the `projects` table and all security policies.
4. Go to **Settings → API** and copy:
   - **Project URL** → this is your `SUPABASE_URL`
   - **service_role key** (NOT the anon/public key) → this is your `SUPABASE_SERVICE_ROLE_KEY`

⚠️ The service role key has full database access. Never expose it in frontend code — it belongs only in this backend's `.env` file.

5. Go to **Authentication → Providers** and make sure Email is enabled (it is by default). Enable Google OAuth here too if you want the "Sign in with Google" button to actually work.

## 2. Get an Anthropic API key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an API key under **API Keys**
3. This is your `ANTHROPIC_API_KEY`. Note: this is billed separately from a claude.ai subscription — API usage is pay-as-you-go.

## 3. Configure environment variables

```bash
cp .env.example .env
```

Then open `.env` and fill in the real values for `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `ANTHROPIC_API_KEY`.

## 4. Install and run locally

```bash
npm install
npm run dev
```

The server starts on `http://localhost:3001` by default. Confirm it's running:

```bash
curl http://localhost:3001/health
```

## 5. API reference

All `/api/projects/*` routes require a Supabase session token in the header:
```
Authorization: Bearer <supabase_access_token>
```
Your frontend gets this token automatically from the Supabase JS client after a user logs in (`supabase.auth.getSession()`).

| Method | Route | Description |
|---|---|---|
| GET | `/api/projects` | List the logged-in user's sites |
| GET | `/api/projects/:id` | Get one site |
| POST | `/api/projects/generate` | Body: `{ prompt, name? }` — generates and saves a new site |
| POST | `/api/projects/:id/regenerate` | Body: `{ prompt }` — replaces an existing site's HTML |
| PATCH | `/api/projects/:id` | Body: `{ name }` — rename a site |
| POST | `/api/projects/:id/publish` | Body: `{ subdomain }` — go live |
| POST | `/api/projects/:id/unpublish` | Take a site offline |
| DELETE | `/api/projects/:id` | Delete a site |
| GET | `/sites/:subdomain` | **Public**, no auth — serves a published site's HTML |

## 6. Deploying

This is a standard Express app, so it deploys cleanly to **Render** or **Railway** (both have free tiers and deploy directly from a GitHub repo). Steps are roughly:

1. Push this folder to a GitHub repo
2. Connect that repo in Render/Railway
3. Set the same environment variables from your `.env` in their dashboard's environment settings
4. Deploy

### Routing subdomains to published sites

For `yoursite.developentation.site` to actually work, you need a wildcard DNS record (`*.developentation.site`) pointing at wherever this backend is hosted, and your hosting platform needs to route any subdomain request to the `/sites/:subdomain` route based on the `Host` header. Render and Railway both support custom wildcard domains — this part needs platform-specific configuration once you've picked one, happy to walk through it then.

## 7. Connecting your existing frontend

The HTML pages built earlier (`login.html`, `dashboard.html`, `builder.html`, `sites.html`) are currently static mockups with fake data and `setTimeout`-simulated AI responses. Connecting them to this real backend means:

1. Add the Supabase JS client (`@supabase/supabase-js` via CDN or npm) to the frontend
2. Replace the fake `handleLogin()` / `handleSignup()` functions with real `supabase.auth.signInWithPassword()` / `supabase.auth.signUp()` calls
3. Replace the hardcoded site cards in `dashboard.html` / `sites.html` with a `fetch('/api/projects')` call that renders real data
4. Replace the simulated chat responses in `builder.html` with a real `fetch('/api/projects/generate')` call

This is a meaningful next step on its own — happy to do it once this backend is deployed and you've confirmed the Supabase/Anthropic keys work.
