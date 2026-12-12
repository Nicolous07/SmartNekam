# SmartNekam

**Kauli mbiu:** Soma. Ungana. Pata Fursa.

SmartNekam ni jukwaa la elimu linalounganisha wanafunzi na nyenzo za masomo, kozi, jumuiya, mitihani na fursa.

## Teknolojia

- Next.js App Router, React na TypeScript
- Supabase Auth, Database, Storage na Row Level Security
- Vercel kwa deployment

## Kuendesha locally

1. Nakili `.env.example` kuwa `.env.local`.
2. Weka `NEXT_PUBLIC_SUPABASE_URL` na `NEXT_PUBLIC_SUPABASE_ANON_KEY` za project ya SmartNekam. Usihifadhi service-role key kwenye browser au GitHub.
3. Endesha:

```bash
npm ci
npm run dev
```

4. Fungua `http://localhost:3000`.

**Database:** app inaunganishwa na Supabase project iliyosanidiwa. SQL scripts zimeondolewa kwenye repository; usafishaji huu haujabadilisha schema, tables, policies au data iliyopo kwenye Supabase.

## Modules zinazoendelea kutumika

- Dashboard na community feed
- Library, notes, vitabu na past papers
- Learn, kozi, Daily Challenge, Study Planner na Flashcards
- Communities, study groups, Q&A, chats na notifications
- Scholarships, internships, admissions na application tracker
- Profiles, certificates na Admin Panel

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run institutions:sync` — synchronize institution directory (requires server-side Supabase credentials)

Secrets na credentials ziwekwe kwenye environment variables za Vercel au kwenye `.env.local` ya kifaa husika pekee.
