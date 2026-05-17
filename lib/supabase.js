import { createClient } from "@supabase/supabase-js";

// Get Supabase credentials from environment variables
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    "Missing Supabase environment variables. " +
    "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your .env.local"
  );
}

// Create and export Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Fetch all players from the players table.
 * Returns an array of player objects.
 *
 * Each player has:
 *   - id: string
 *   - name: string
 *   - price: number
 *   - is_foreign: boolean
 *   - positions: string[] (PostgreSQL array)
 *   - rating: number
 */
export async function fetchPlayers() {
  try {
    const { data, error } = await supabase
      .from("players")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.error("[Supabase] fetchPlayers error:", error);
      return null;
    }

    // Transform database schema to component schema (snake_case → camelCase)
    return data.map((player) => ({
      id: player.id,
      name: player.name,
      price: player.price,
      isForeign: player.is_foreign,
      positions: player.positions,
      rating: player.rating,
    }));
  } catch (err) {
    console.error("[Supabase] fetchPlayers exception:", err);
    return null;
  }
}

/**
 * Save a lineup (squad) to the lineups table.
 *
 * @param {string} formation - e.g., "4-3-3"
 * @param {number} remainingBudget - Euros remaining
 * @param {object} squadData - The squad object from state: { [positionId]: playerObject }
 * @param {string} [userId] - Optional user ID (if using authentication)
 * @returns {Promise<{id, error}>} The saved lineup ID or error
 */
export async function saveLineup(
  formation,
  remainingBudget,
  squadData,
  userId = null
) {
  try {
    const { data, error } = await supabase
      .from("lineups")
      .insert([
        {
          user_id: userId,
          formation,
          remaining_budget: remainingBudget,
          squad_data: squadData,
        },
      ])
      .select("id")
      .single();

    if (error) {
      console.error("[Supabase] saveLineup error:", error);
      return { id: null, error };
    }

    console.log("[Supabase] Lineup saved with ID:", data.id);
    return { id: data.id, error: null };
  } catch (err) {
    console.error("[Supabase] saveLineup exception:", err);
    return { id: null, error: err };
  }
}

/**
 * Fetch all saved lineups (optionally filtered by userId).
 *
 * @param {string} [userId] - Optional user ID to filter by
 * @returns {Promise<Array>} Array of lineup objects or null on error
 */
export async function fetchLineups(userId = null) {
  try {
    let query = supabase.from("lineups").select("*");

    if (userId) {
      query = query.eq("user_id", userId);
    }

    const { data, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      console.error("[Supabase] fetchLineups error:", error);
      return null;
    }

    return data;
  } catch (err) {
    console.error("[Supabase] fetchLineups exception:", err);
    return null;
  }
}

/**
 * Delete a lineup by ID.
 *
 * @param {string} lineupId - UUID of the lineup to delete
 * @returns {Promise<{success, error}>}
 */
export async function deleteLineup(lineupId) {
  try {
    const { error } = await supabase
      .from("lineups")
      .delete()
      .eq("id", lineupId);

    if (error) {
      console.error("[Supabase] deleteLineup error:", error);
      return { success: false, error };
    }

    console.log("[Supabase] Lineup deleted:", lineupId);
    return { success: true, error: null };
  } catch (err) {
    console.error("[Supabase] deleteLineup exception:", err);
    return { success: false, error: err };
  }
}
