-- ============================================================================
-- SUPABASE SQL DDL & SEED DATA
-- Run this entire script in Supabase SQL Editor
-- ============================================================================

-- ─── 1. CREATE PLAYERS TABLE ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price BIGINT NOT NULL,
  is_foreign BOOLEAN NOT NULL,
  positions TEXT[] NOT NULL,  -- PostgreSQL array of position strings
  rating INTEGER NOT NULL CHECK (rating >= 0 AND rating <= 100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on positions for faster filtering
CREATE INDEX IF NOT EXISTS idx_players_positions ON players USING GIN (positions);

-- ─── 2. CREATE LINEUPS TABLE ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lineups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,  -- Optional: link to auth.users if you add authentication
  formation TEXT NOT NULL,
  remaining_budget BIGINT NOT NULL,
  squad_data JSONB NOT NULL,  -- Stores { [positionId]: playerObject }
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for user queries
CREATE INDEX IF NOT EXISTS idx_lineups_user_id ON lineups(user_id);

-- ─── 3. SEED DATA: PLAYERS ────────────────────────────────────────────────
INSERT INTO players (id, name, price, is_foreign, positions, rating) VALUES
-- Goalkeepers
('p1', 'T. Courtois', 60000000, true, ARRAY['GK'], 90),
('p2', 'A. Onana', 45000000, true, ARRAY['GK'], 84),
('p3', 'A. Günok', 8000000, false, ARRAY['GK'], 78),

-- Fullbacks / Wingbacks
('p4', 'L. Hernández', 55000000, true, ARRAY['LB', 'LWB'], 85),
('p5', 'T. Alexander-Arnold', 80000000, true, ARRAY['RB', 'RWB', 'CM'], 87),
('p6', 'M. Müldür', 15000000, false, ARRAY['RB', 'RWB'], 79),
('p7', 'F. Kadioglu', 30000000, false, ARRAY['LB', 'LWB', 'LM'], 82),

-- Centre-backs
('p8', 'R. Dias', 70000000, true, ARRAY['CB'], 88),
('p9', 'M. Demiral', 30000000, false, ARRAY['CB'], 82),
('p10', 'W. Saliba', 75000000, true, ARRAY['CB'], 87),
('p11', 'K. Ayhan', 12000000, false, ARRAY['CB'], 80),

-- Defensive / Central midfielders
('p12', 'H. Çalhanoğlu', 45000000, false, ARRAY['CDM', 'CM'], 84),
('p13', 'F. de Jong', 80000000, true, ARRAY['CDM', 'CM'], 87),
('p14', 'J. Bellingham', 150000000, true, ARRAY['CM', 'CAM'], 90),
('p15', 'İ. Yüksek', 9000000, false, ARRAY['CDM', 'CM'], 76),

-- Wide midfielders / Wingers
('p16', 'K. Mbappé', 180000000, true, ARRAY['LW', 'ST'], 91),
('p17', 'S. Akturkoglu', 25000000, false, ARRAY['LW', 'RW'], 80),
('p18', 'B. Saka', 120000000, true, ARRAY['RW', 'RM', 'LW'], 88),
('p19', 'Y. Yazici', 20000000, false, ARRAY['RM', 'LM', 'CAM'], 79),

-- Attacking midfielders
('p20', 'A. Güler', 40000000, true, ARRAY['CAM', 'LW'], 82),
('p21', 'M. Özil', 10000000, false, ARRAY['CAM'], 75),

-- Strikers / Forwards
('p22', 'V. Osimhen', 100000000, true, ARRAY['ST'], 88),
('p23', 'H. Kane', 90000000, true, ARRAY['ST'], 90),
('p24', 'B. Yilmaz', 5000000, false, ARRAY['ST'], 74),
('p25', 'M. Rashford', 60000000, true, ARRAY['ST', 'LW'], 84),
('p26', 'S. Szymanski', 22000000, true, ARRAY['CAM', 'CM', 'ST'], 81)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- NOTES:
--
-- 1. After running this, you can verify in Supabase dashboard:
--    - players table should have 26 rows
--    - lineups table is ready to accept new squad saves
--
-- 2. When users save a squad, the squad_data JSONB will look like:
--    {
--      "gk": { "id": "p1", "name": "T. Courtois", "price": 60000000, ... },
--      "lcb": { "id": "p8", "name": "R. Dias", "price": 70000000, ... },
--      ...
--    }
--
-- 3. Enable Row Level Security (RLS) if you add authentication:
--    - Create policies so users can only read players (public)
--    - Users can only read/write their own lineups
--
-- ============================================================================
