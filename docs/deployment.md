# Put it online

The app is online at https://personal-ai-engineer-os.vercel.app. This page explains how it was set up, with free plans: **Supabase** for the database, **Render** for the backend and **Vercel** for the frontend.

Checked against the official docs and used for the real setup on 1 January 2027. Free plans change, so check the links before you start.

## What the free plans can't do

| Service | Limit |
|---|---|
| [Render](https://render.com/docs/free) | The backend sleeps after 15 minutes without visitors. Waking up takes about a minute, so the first visit can show an error. Press **Try again** |
| [Supabase](https://supabase.com/docs/guides/platform/free-project-pausing) | A project that is hardly used for a week can be paused. You get an email first, and can start it again |
| [Vercel](https://vercel.com/docs/plans/hobby) | Has monthly limits, far above what one person needs |

Don't use Render's own free database: it is deleted after 30 days.

## 1. Database, on Supabase

You already have a Supabase project for the login. The same project can hold the data.

1. Press **Connect** and choose **Session pooler**. Render needs this one, because the direct address only works over IPv6 on the free plan.
2. Copy the address and put your database password in it. If the password has characters such as `&`, `#` or `?`, they must be [percent-encoded](https://en.wikipedia.org/wiki/Percent-encoding). A password with only letters and numbers avoids this.
3. Look at the region in the address, such as `eu-central-1`. The `region` in [render.yaml](../render.yaml) should be the one closest to it, and it is hard to change later.

Keep this address secret. Anyone who has it can read everything.

Supabase puts a public API in front of the database. The migrations turn on row level security for every table, so that API gets nothing.

## 2. Backend, on Render

1. In Render, choose **New → Blueprint** and pick this repository. It reads [render.yaml](../render.yaml).
2. Render asks for these values:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | The address from step 1 |
   | `SUPABASE_URL` | Your Supabase project URL |
   | `CORS_ORIGINS` | `http://localhost:3000` for now. You change it in step 4 |
   | `OPENAI_API_KEY` | Your OpenAI key |

3. When it is ready, open `https://<your-backend>.onrender.com/api/health`. It should say `{"status":"ok"}`.

The tables are created on the first start.

If the log says `password authentication failed`, the password in `DATABASE_URL` is wrong. Remove the `[ ]` brackets around it, or reset the database password in Supabase and save the new address in Render.

## 3. Frontend, on Vercel

1. Import this repository and set **Root Directory** to `frontend`. Vercel finds Next.js by itself, so there is no setup file for it.
2. Add these before the first build, because they become part of the pages:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key. It is meant to be public |
   | `NEXT_PUBLIC_API_URL` | `https://<your-backend>.onrender.com` |

Never put the database address or the OpenAI key here. Everything that starts with `NEXT_PUBLIC_` can be read by any visitor.

## 4. Connect them

1. **Render:** change `CORS_ORIGINS` to your Vercel address, such as `https://my-app.vercel.app`.
2. **Supabase:** under **Authentication → URL Configuration**, set **Site URL** to the same address and add `https://my-app.vercel.app/**` to the redirect URLs. Add `http://localhost:3000/**` too, if you still want to work on your computer.

## 5. Protect your OpenAI credit

**Do this before you share the link.** Each account can ask 60 questions a day, and anyone could make an account.

1. Create your own account in the app.
2. In Supabase, turn off **Allow new users to sign up**.
3. In OpenAI, keep the credit small and leave automatic recharge off.

## Run it with Docker

This runs everything on your computer in containers. It needs [Docker](https://docs.docker.com/get-started/get-docker/) and the same `.env` file.

```bash
docker compose up --build
```

The files follow the official format, but **they haven't been run yet**, because Docker wasn't installed where they were written. Stop `./dev.sh` first, because both use ports 3000 and 8000.
