# Supabase Integration Guide

This guide walks you through setting up Supabase for your SquadBuilderApp to replace mock data with a real PostgreSQL database and enable squad saving functionality.

---

## 📋 Overview

You now have:

| Component | Purpose |
|-----------|---------|
| **SQL_SETUP.sql** | DDL + seed data for `players` and `lineups` tables |
| **lib/supabase.js** | Supabase client setup + helper functions |
| **.env.local** | Environment variables (Supabase credentials) |
| **Field.jsx** | Updated to fetch players & save lineups |

---

## 🚀 Step-by-Step Setup

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up (free tier is fine)
2. Click **"New Project"** and fill in:
   - **Name**: `squadbuilder` (or your preference)
   - **Database Password**: Create a strong password
   - **Region**: Choose closest to you
3. Wait ~2 minutes for the project to initialize
4. Once ready, go to **Settings → API** and copy:
   - **Project URL** (looks like `https://xxx.supabase.co`)
   - **Anon Key** (looks like `eyJhbGciOiJIUzI1NiI...`)

### 2. Set Environment Variables

1. In your project root, create/edit `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Replace with your **actual** Supabase credentials from Step 1.

### 3. Create Database Tables & Seed Data

1. In Supabase dashboard, go to **SQL Editor**
2. Click **"New Query"**
3. Paste the **entire contents** of `SQL_SETUP.sql` (in your project root)
4. Click **"Run"** (Cmd/Ctrl + Enter)
5. You should see:
   - Tables `players` and `lineups` created ✓
   - 26 players inserted ✓

**Verify:** Go to **Table Editor** → click `players` → you should see 26 rows.

### 4. Install Dependencies

In your terminal:

```bash
npm install @supabase/supabase-js
```

or if using yarn:

```bash
yarn add @supabase/supabase-js
```

### 5. Test the Integration

1. Start your dev server:
   ```bash
   npm run dev
   ```
2. Open your app and check:
   - ✓ Player list loads (no "MOCK_PLAYERS" errors)
   - ✓ You can assign players to slots
   - ✓ The "Save Squad" button appears at the bottom

---

## 📊 Database Schema

### `players` Table

```sql
CREATE TABLE players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price BIGINT NOT NULL,
  is_foreign BOOLEAN NOT NULL,
  positions TEXT[] NOT NULL,  -- PostgreSQL array: ["GK"], ["LW", "ST"]
  rating INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Example Row:**
```
id: "p1"
name: "T. Courtois"
price: 60000000
is_foreign: true
positions: ["GK"]
rating: 90
```

### `lineups` Table

```sql
CREATE TABLE lineups (
  id UUID PRIMARY KEY,
  user_id UUID,  -- NULL for now; add later with authentication
  formation TEXT NOT NULL,
  remaining_budget BIGINT NOT NULL,
  squad_data JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Example Saved Lineup (squad_data column):**
```json
{
  "gk": { "id": "p1", "name": "T. Courtois", "price": 60000000, ... },
  "lcb": { "id": "p8", "name": "R. Dias", "price": 70000000, ... },
  "rcb": { "id": "p10", "name": "W. Saliba", "price": 75000000, ... },
  "lb": { "id": "p4", "name": "L. Hernández", "price": 55000000, ... },
  ...
}
```

---

## 🔗 Code Changes Summary

### **Field.jsx Updates**

#### Import Supabase Functions
```javascript
import { fetchPlayers, saveLineup } from "../lib/supabase";
```

#### Added State
```javascript
const [players,            setPlayers]            = useState([]);
const [isLoadingPlayers,   setIsLoadingPlayers]   = useState(true);
const [isSaving,           setIsSaving]           = useState(false);
const [saveMessage,        setSaveMessage]        = useState(null);
```

#### Fetch Players on Mount
```javascript
useEffect(() => {
  const loadPlayers = async () => {
    setIsLoadingPlayers(true);
    const fetchedPlayers = await fetchPlayers();
    if (fetchedPlayers) {
      setPlayers(fetchedPlayers);
    }
    setIsLoadingPlayers(false);
  };
  loadPlayers();
}, []);
```

#### Save Squad Handler
```javascript
const handleSaveSquad = useCallback(async () => {
  if (Object.keys(squad).length === 0) {
    setSaveMessage("error");
    return;
  }
  
  setIsSaving(true);
  const { id, error } = await saveLineup(
    activeFormation,
    remainingBudget,
    squad
  );
  
  if (error) {
    setSaveMessage("error");
  } else {
    setSaveMessage("success");
  }
  setIsSaving(false);
}, [activeFormation, remainingBudget, squad]);
```

#### Updated PlayerPickerModal
- Now accepts `availablePlayers` prop
- Replaced all `MOCK_PLAYERS` references with passed `players`

#### New UI Elements
- **Loading indicator** while fetching players
- **Save Squad button** (fixed at bottom)
- **Save feedback** messages (success/error)

---

## 🛠️ Helper Functions in `lib/supabase.js`

### `fetchPlayers()`
- Fetches all players from the database
- Auto-converts `is_foreign` → `isForeign` for React
- Returns array or `null` on error

### `saveLineup(formation, remainingBudget, squadData, userId)`
- Saves a complete squad to the `lineups` table
- Returns `{ id, error }` object
- `userId` is optional (for future auth)

### `fetchLineups(userId?)`
- Retrieves saved lineups
- Optional filter by user ID

### `deleteLineup(lineupId)`
- Deletes a specific lineup
- Returns `{ success, error }`

---

## 📝 Usage Examples

### Example 1: Manually Fetch Lineups
```javascript
import { fetchLineups } from "@/lib/supabase";

// In a component:
useEffect(() => {
  const loadMyLineups = async () => {
    const lineups = await fetchLineups(); // all lineups
    console.log(lineups);
  };
  loadMyLineups();
}, []);
```

### Example 2: Add a "Load Lineup" Feature
```javascript
const handleLoadLineup = async (lineupId) => {
  // Fetch specific lineup from database
  const { data } = await supabase
    .from("lineups")
    .select("*")
    .eq("id", lineupId)
    .single();
  
  // Restore squad state
  setSquad(data.squad_data);
  setActiveFormation(data.formation);
  setRemainingBudget(data.remaining_budget);
};
```

---

## 🔒 Future: Add Authentication (Optional)

When you're ready to add user authentication:

1. **Enable Auth** in Supabase:
   - Dashboard → Authentication → Providers
   - Enable Email/Password or OAuth

2. **Update `saveLineup()`**:
   ```javascript
   const { data: { user } } = await supabase.auth.getUser();
   await saveLineup(formation, remainingBudget, squad, user?.id);
   ```

3. **Add Row Level Security (RLS)**:
   ```sql
   ALTER TABLE lineups ENABLE ROW LEVEL SECURITY;
   
   CREATE POLICY "Users can read all players"
     ON players FOR SELECT USING (true);
   
   CREATE POLICY "Users own their lineups"
     ON lineups FOR ALL USING (auth.uid() = user_id);
   ```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| **"Missing Supabase environment variables"** | Check `.env.local` is in project root with correct keys |
| **Players don't load** | Check Supabase dashboard → SQL Editor → Run `SELECT * FROM players;` |
| **Save button doesn't work** | Open browser console (F12) → check error logs |
| **"Positions is not an array"** | Ensure `SQL_SETUP.sql` was run completely |

---

## 📦 Files Overview

```
transferapp/
├── SQL_SETUP.sql                    ← Run this in Supabase SQL Editor
├── .env.local                       ← Your Supabase credentials
├── .env.local.example               ← Template (don't remove)
├── lib/
│   └── supabase.js                  ← Supabase client + helpers
├── components/
│   └── Field.jsx                    ← Updated with Supabase integration
├── app/
│   ├── page.tsx
│   └── layout.tsx
└── package.json                     ← Added @supabase/supabase-js
```

---

## ✅ Next Steps

- [ ] Create Supabase account & project
- [ ] Set environment variables
- [ ] Run SQL_SETUP.sql
- [ ] Install dependencies (`npm install`)
- [ ] Start dev server (`npm run dev`)
- [ ] Build a lineup and click "Save Squad"
- [ ] Check Supabase dashboard → `lineups` table → new row appeared ✓

---

## 🎯 Quick Reference

**Fetch all players:**
```javascript
const players = await fetchPlayers();
```

**Save a squad:**
```javascript
const { id, error } = await saveLineup(
  "4-3-3",           // formation
  25_000_000,        // remaining budget
  { gk: {...}, ... } // squad object
);
```

**Check saved lineups in Supabase:**
- Dashboard → Table Editor → `lineups` → view rows

---

**That's it!** Your SquadBuilderApp is now backed by a real database. 🚀
