# Apex · Life

Phone-first life + detox dashboard: today, evening log, habits, natural food, and a 3D neuron brain.

- Next.js 15 (App Router) · TypeScript · Tailwind · Zustand · Supabase (RLS on every table) · three.js
- Week 1 = measure only. Every number on screen comes from what's logged; targets come from the info pack.
- Sign-in is single-owner: the first account is created through the `claim-account` edge function (no email needed); later sign-ups are refused.

## Develop

```bash
cp .env.example .env.local   # fill in the Supabase URL + publishable key
npm install
npm run dev
npm test
```
