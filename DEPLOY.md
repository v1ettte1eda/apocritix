# Put Apocritix on your own domain

About 30–45 minutes, mostly sign-ups. Everything from the claude.ai version comes along.

## What you need

| Account | Cost | Used for |
| --- | --- | --- |
| GitHub | Free | Holds the code |
| Vercel | Free (Hobby) | Hosts the website and the two small servers in `api/` |
| Upstash (inside Vercel) | Free tier | Saves personal share links for 90 days |
| Anthropic Console | Pay per use; set a monthly limit (e.g. $10) | Powers the AI assistant |
| A domain, e.g. apocritix.com | About $10–15 a year | Your web address |

Vercel's free Hobby plan is for non-commercial use. Fine for a student competition prototype; move to Pro once you charge customers.

## 1. Put the code on GitHub

1. Sign in at github.com → **New repository** → name it `apocritix` → **Private** → Create.
2. Unzip the source zip on your computer.
3. On the new repo's page click **uploading an existing file**, drag in everything inside the unzipped `eye-app` folder (not the folder itself), and **Commit changes**.

## 2. Deploy on Vercel

1. Go to vercel.com → **Sign up with GitHub**.
2. **Add New… → Project** → import `apocritix`. Vercel detects **Vite**; leave the build settings alone.
3. Open **Environment Variables** and add:
   - `VITE_ASSISTANT_URL` = `/api/assistant`
   - `VITE_SHARE_API` = `/api/share`
   - `ANTHROPIC_API_KEY` = your key from step 4 (you can add it later)
4. **Deploy**. In a minute you'll have a live address like `apocritix.vercel.app`.

## 3. Turn on share links (free)

1. In the Vercel project: **Storage → Create Database → Upstash for Redis** → free plan → connect it to this project.
   It adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` variables for you.
2. **Deployments → ⋯ → Redeploy** so the site picks them up.

## 4. Turn on the AI assistant

1. console.anthropic.com → sign up → **Billing**: add a little credit and set a **monthly spend limit**.
2. **API Keys → Create key**, copy it.
3. In Vercel: **Settings → Environment Variables** → `ANTHROPIC_API_KEY` = the key → Save → Redeploy.
   The key stays on the server. It is never in the website's code.

Without a key, the assistant still works in clearly labeled "Demo mode" with the reviewed answers.

## 5. Connect your domain

1. Buy the domain (Vercel → **Domains** sells them, or use Namecheap, Porkbun or Cloudflare).
2. Vercel project → **Settings → Domains** → add `apocritix.com` and `www.apocritix.com` → follow the DNS steps shown.
3. Optional hardening: add `ALLOWED_ORIGINS` = `https://apocritix.com,https://www.apocritix.com` and redeploy.

## 6. After it's live

- Update the Instagram bio link and the application with your new address.
- Every time you change the code on GitHub, Vercel redeploys automatically.

## What runs where

| Feature | On your site |
| --- | --- |
| Website, 3D eye, all screens, guided demo, logo animation | Static files, free |
| AI assistant | `api/assistant.ts` + your Anthropic key; safety questions never reach the AI |
| Share links | `api/share.ts` + Upstash; fictional demo data only, kept 90 days |
| Read-aloud | The browser's built-in voice |
| Uploaded retinal images | Stay in the viewer's browser; never uploaded to a server |

Before handling any real patient data you'd need HIPAA-compliant hosting, logins, consent and audit logs. This setup is for the fictional demo only.
