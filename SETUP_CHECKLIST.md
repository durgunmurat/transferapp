# 🚀 Quick Setup Checklist

Copy-paste this checklist into your project notes.

## Phase 1: Supabase Account & Project (5 min)

- [ ] Go to https://supabase.com and create account
- [ ] Create new project (name: "squadbuilder")
- [ ] Wait for project initialization (~2 min)
- [ ] Go to Settings → API
- [ ] Copy **Project URL** and **Anon Key**

## Phase 2: Environment Variables (1 min)

- [ ] Create `.env.local` in project root (if not exists)
- [ ] Paste these two lines:
  ```
  NEXT_PUBLIC_SUPABASE_URL=<your-project-url>
  NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
  ```
- [ ] Replace with actual credentials from Phase 1

## Phase 3: Database Setup (2 min)

- [ ] Open Supabase dashboard → SQL Editor
- [ ] Click "New Query"
- [ ] Copy entire contents of `SQL_SETUP.sql`
- [ ] Paste into SQL Editor
- [ ] Click **Run** (Cmd/Ctrl + Enter)
- [ ] Verify: Table Editor shows `players` table with 26 rows ✓

## Phase 4: Dependencies (1 min)

```bash
npm install @supabase/supabase-js
```

## Phase 5: Testing (5 min)

- [ ] Run `npm run dev`
- [ ] Open app in browser
- [ ] Verify: Players load (no errors)
- [ ] Verify: Can click slots and assign players
- [ ] Verify: "Save Squad" button appears at bottom
- [ ] Create a squad with 5+ players
- [ ] Click "Save Squad"
- [ ] Check Supabase dashboard → Table Editor → `lineups` table → new row? ✓

---

## 🎉 All Done!

Your SquadBuilderApp now uses Supabase as the backend.

### What You Can Do Now:
- ✓ Fetch players from PostgreSQL (instead of mock data)
- ✓ Save lineups to database
- ✓ View saved lineups in Supabase dashboard

### Next Steps (Optional):
- Add authentication (email/password signup)
- Build a "View My Lineups" feature
- Add lineup editing/deletion
- Deploy to Vercel with environment variables

---

**Questions?** Check `SUPABASE_INTEGRATION.md` for detailed docs.
