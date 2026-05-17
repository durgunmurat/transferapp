# 🚀 Future Features & Code Examples

This document shows how to extend your SquadBuilderApp with additional Supabase features.

---

## 1. Load a Saved Lineup

### Add to Field.jsx State
```javascript
const [savedLineups, setSavedLineups] = useState([]);
const [isLoadingLineups, setIsLoadingLineups] = useState(false);
```

### Add useEffect to Fetch Lineups
```javascript
useEffect(() => {
  const loadLineups = async () => {
    setIsLoadingLineups(true);
    const lineups = await fetchLineups(); // No userId = get all
    if (lineups) setSavedLineups(lineups);
    setIsLoadingLineups(false);
  };
  loadLineups();
}, []);
```

### Add Load Handler
```javascript
const handleLoadLineup = useCallback((lineup) => {
  setSquad(lineup.squad_data);
  setActiveFormation(lineup.formation);
  setRemainingBudget(lineup.remaining_budget);
  // Recalculate foreign players count
  const foreignCount = Object.values(lineup.squad_data).filter(
    (p) => p.isForeign
  ).length;
  setForeignPlayerCount(foreignCount);
}, []);
```

### Display Saved Lineups
```javascript
{savedLineups.length > 0 && (
  <div className="w-full max-w-sm px-4">
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
      <h3 className="text-white font-black text-sm mb-3">Saved Lineups</h3>
      <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
        {savedLineups.map((lineup) => (
          <button
            key={lineup.id}
            onClick={() => handleLoadLineup(lineup)}
            className="text-left px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs text-zinc-300 transition-colors"
          >
            <p className="font-bold text-white">{lineup.formation}</p>
            <p className="text-[9px] text-zinc-500">
              {new Date(lineup.created_at).toLocaleDateString()}
            </p>
          </button>
        ))}
      </div>
    </div>
  </div>
)}
```

---

## 2. Delete a Saved Lineup

### Add Delete Handler
```javascript
const handleDeleteLineup = useCallback(async (lineupId) => {
  if (!confirm("Delete this lineup?")) return;
  
  const { success, error } = await deleteLineup(lineupId);
  if (success) {
    setSavedLineups((prev) => prev.filter((l) => l.id !== lineupId));
    setSaveMessage("success"); // "Lineup deleted" 
  } else {
    setSaveMessage("error");
  }
  setTimeout(() => setSaveMessage(null), 3000);
}, []);
```

### Add Delete Button to Lineup Row
```javascript
{savedLineups.map((lineup) => (
  <div key={lineup.id} className="flex items-center justify-between">
    <button
      onClick={() => handleLoadLineup(lineup)}
      className="flex-1 text-left px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg"
    >
      {lineup.formation}
    </button>
    <button
      onClick={() => handleDeleteLineup(lineup.id)}
      className="ml-2 px-3 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-xs text-white"
    >
      ✕
    </button>
  </div>
))}
```

---

## 3. Export Lineup as JSON

### Add Export Handler
```javascript
const handleExportSquad = useCallback(() => {
  const exportData = {
    formation: activeFormation,
    remainingBudget,
    squad: squad,
    players: Object.values(squad).map((p) => p.name),
    totalSpent: INITIAL_BUDGET - remainingBudget,
    exportedAt: new Date().toISOString(),
  };
  
  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lineup-${activeFormation}-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}, [activeFormation, remainingBudget, squad]);
```

### Add Export Button
```javascript
<button
  onClick={handleExportSquad}
  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs text-zinc-300"
>
  📥 Export JSON
</button>
```

---

## 4. Add Authentication

### Install Auth Package
```bash
npm install @supabase/auth-helpers-nextjs
```

### Create Auth Context (app/AuthProvider.tsx)
```typescript
'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

const AuthContext = createContext<{ user: User | null }>({ user: null });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));

    const { data: listener } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener?.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
```

### Use Auth in Field.jsx
```javascript
import { useAuth } from "@/app/AuthProvider";

export default function SquadBuilderApp() {
  const { user } = useAuth();
  
  // Update handleSaveSquad
  const handleSaveSquad = useCallback(async () => {
    const { id, error } = await saveLineup(
      activeFormation,
      remainingBudget,
      squad,
      user?.id // Now pass actual userId!
    );
    // ...
  }, [activeFormation, remainingBudget, squad, user?.id]);

  // Only show save button if logged in
  if (!user) {
    return <div className="text-center">Please log in to save lineups</div>;
  }

  // ... rest of component
}
```

---

## 5. Duplicate a Lineup

### Add Duplicate Handler
```javascript
const handleDuplicateLineup = useCallback((lineup) => {
  setSquad(lineup.squad_data);
  setActiveFormation(lineup.formation);
  setRemainingBudget(lineup.remaining_budget);
  setSaveMessage(null); // Clear any previous message
  // User can now modify and save as new
}, []);
```

---

## 6. Search/Filter Saved Lineups

### Add Filter State
```javascript
const [filterFormation, setFilterFormation] = useState("all");

const filteredLineups = useMemo(() => {
  if (filterFormation === "all") return savedLineups;
  return savedLineups.filter((l) => l.formation === filterFormation);
}, [savedLineups, filterFormation]);
```

### Add Filter UI
```javascript
<div className="flex gap-2">
  {["all", "4-3-3", "4-4-2", "4-2-3-1", "3-5-2"].map((formation) => (
    <button
      key={formation}
      onClick={() => setFilterFormation(formation)}
      className={`px-2 py-1 text-xs rounded ${
        filterFormation === formation
          ? "bg-lime-400 text-zinc-900"
          : "bg-zinc-800 text-zinc-300"
      }`}
    >
      {formation === "all" ? "All" : formation}
    </button>
  ))}
</div>
```

---

## 7. Share Lineup with Friends

### Add Share Handler
```javascript
const handleShareLineup = useCallback(async (lineupId) => {
  const shareUrl = `${window.location.origin}?lineup=${lineupId}`;
  
  if (navigator.share) {
    // Native share (mobile)
    await navigator.share({
      title: `Check out my ${activeFormation} squad!`,
      url: shareUrl,
    });
  } else {
    // Fallback: copy to clipboard
    navigator.clipboard.writeText(shareUrl);
    alert("Link copied to clipboard!");
  }
}, [activeFormation]);
```

### Add Query Param Loading
```javascript
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const lineupId = params.get("lineup");
  
  if (lineupId) {
    const loadSharedLineup = async () => {
      const { data } = await supabase
        .from("lineups")
        .select("*")
        .eq("id", lineupId)
        .single();
      
      if (data) handleLoadLineup(data);
    };
    loadSharedLineup();
  }
}, []);
```

---

## 8. Statistics & Analytics

### Add Stats Page Component
```typescript
// components/StatsPage.tsx
'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function StatsPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const loadStats = async () => {
      const { data: lineups } = await supabase
        .from("lineups")
        .select("squad_data, formation");

      const stats = {
        totalLineups: lineups?.length || 0,
        mostUsedFormation: // aggregate by formation
        averageSquadValue: // calculate from squad_data
        mostBoughtPlayer: // count player purchases
      };
      
      setStats(stats);
    };
    loadStats();
  }, []);

  return (
    <div>
      <h2>Your Stats</h2>
      <p>Total Lineups: {stats?.totalLineups}</p>
      <p>Most Used Formation: {stats?.mostUsedFormation}</p>
      {/* ... */}
    </div>
  );
}
```

---

## 9. Real-time Lineup Updates (with Supabase Subscriptions)

### Add Real-time Sync
```javascript
useEffect(() => {
  const subscription = supabase
    .channel("lineups")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "lineups" },
      (payload) => {
        // Refresh lineups when someone saves
        if (payload.eventType === "INSERT") {
          setSavedLineups((prev) => [payload.new, ...prev]);
        }
      }
    )
    .subscribe();

  return () => subscription.unsubscribe();
}, []);
```

---

## 10. Bulk Operations

### Export Multiple Lineups
```javascript
const handleExportAll = useCallback(() => {
  const csv = [
    ["Formation", "Players", "Budget Used", "Date"],
    ...savedLineups.map((l) => [
      l.formation,
      Object.values(l.squad_data).map((p) => p.name).join("; "),
      INITIAL_BUDGET - l.remaining_budget,
      new Date(l.created_at).toLocaleDateString(),
    ]),
  ]
    .map((row) => row.map((cell) => `"${cell}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "lineups-export.csv";
  a.click();
  URL.revokeObjectURL(url);
}, [savedLineups]);
```

---

## 🔌 Summary of Functions in lib/supabase.js

| Function | Purpose | Returns |
|----------|---------|---------|
| `fetchPlayers()` | Get all players | Array or null |
| `saveLineup()` | Save squad to DB | { id, error } |
| `fetchLineups(userId?)` | Get saved lineups | Array or null |
| `deleteLineup(id)` | Delete lineup | { success, error } |

### Add New Functions as Needed
```javascript
// lib/supabase.js

export async function updateLineup(lineupId, updates) {
  const { data, error } = await supabase
    .from("lineups")
    .update(updates)
    .eq("id", lineupId)
    .select("*")
    .single();
  
  return { data, error };
}

export async function duplicateLineup(sourceId) {
  const { data: source } = await supabase
    .from("lineups")
    .select("*")
    .eq("id", sourceId)
    .single();
  
  if (!source) return { id: null, error: "Not found" };
  
  return await saveLineup(
    source.formation,
    source.remaining_budget,
    source.squad_data,
    source.user_id
  );
}
```

---

## 📚 Useful Resources

- **Supabase Docs:** https://supabase.com/docs
- **PostgrSQL Arrays:** https://www.postgresql.org/docs/current/arrays.html
- **JSONB Queries:** https://supabase.com/docs/guides/database/json
- **Row Level Security:** https://supabase.com/docs/guides/auth/row-level-security
- **Real-time:** https://supabase.com/docs/guides/realtime

---

**Happy coding!** 🚀
