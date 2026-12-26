# VITORA

VITORA is a multi-campus event discovery and pass platform. The first campus configured is VIT-AP University.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth + Postgres with row-level security
- Vercel deployment (connect this repository to the dedicated VITORA Vercel account)

## Local setup
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Run `npm run dev`.

## Current build
- Cinematic VITORA opening sequence with letter reveal, replay, pause, slow-motion and skip controls.
- Event discovery, category filtering, search and event detail view.
- Supabase magic-link sign-in.
- Pass registration flow for published database events.
- VIT-AP organiser application submission.
- Responsive desktop and mobile layout.

The sample VITOPIA '27, TechSpark Hackathon and Kinetic Crew Night cards are demo content until matching approved event records exist in Supabase.

## Deployment
Connect `jamidineshkumar/vitora` to the separate VITORA Vercel account. Configure the two public Supabase environment variables for Production, Preview and Development, then deploy. Never add a Supabase service-role key to a `NEXT_PUBLIC_` variable.
