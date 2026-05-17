"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { fetchPlayers, saveLineup } from "../lib/supabase";

// ─── Constants ────────────────────────────────────────────────────────────────
const INITIAL_BUDGET       = 50_000_000;
const FOREIGN_PLAYER_LIMIT = 12;

// ─── Player Catalogue ─────────────────────────────────────────────────────────
// Players are now fetched from Supabase on component mount.
// See SquadBuilderApp useEffect for Supabase integration.

// ─── Position Group Map ───────────────────────────────────────────────────────
// Maps every slot label that appears in FORMATIONS to a set of canonical
// `positions` strings present in MOCK_PLAYERS. A player is eligible for a slot
// when their `positions` array intersects this set.
//
// Design rule: be permissive — a CM can fill a CDM/LM/RM slot in a pinch,
// a ST can fill a LAM/RAM in pressing systems, etc. Adjust to taste.
const POSITION_GROUP_MAP = {
  GK:  ["GK"],
  LB:  ["LB", "LWB"],
  RB:  ["RB", "RWB"],
  LWB: ["LWB", "LB"],
  RWB: ["RWB", "RB"],
  CB:  ["CB"],
  CDM: ["CDM", "CM"],
  CM:  ["CM", "CDM", "CAM"],
  LM:  ["LM", "LW", "CM"],
  RM:  ["RM", "RW", "CM"],
  LW:  ["LW", "LM", "ST"],
  RW:  ["RW", "RM", "ST"],
  LAM: ["CAM", "CM", "LW"],
  CAM: ["CAM", "CM"],
  RAM: ["CAM", "CM", "RW"],
  ST:  ["ST", "LW", "RW"],
};

/**
 * Returns the subset of players who are eligible for `slotLabel`.
 * Falls back to ALL players if the label has no mapping (safety net).
 */
function getEligiblePlayers(slotLabel, players = []) {
  const allowedPositions = POSITION_GROUP_MAP[slotLabel];
  if (!allowedPositions) return players;
  return players.filter((p) =>
    p.positions.some((pos) => allowedPositions.includes(pos))
  );
}

// ─── Formation Data ───────────────────────────────────────────────────────────
// Grid uses 7 rows × 5 cols. Row 1 = attacking end, row 7 = goalkeeper.
const FORMATIONS = {
  "4-3-3": {
    positions: [
      { id: "lw",  label: "LW",  row: 1, col: 1 },
      { id: "st",  label: "ST",  row: 1, col: 3 },
      { id: "rw",  label: "RW",  row: 1, col: 5 },
      { id: "lcm", label: "CM",  row: 3, col: 2 },
      { id: "cm",  label: "CM",  row: 3, col: 3 },
      { id: "rcm", label: "CM",  row: 3, col: 4 },
      { id: "lb",  label: "LB",  row: 5, col: 1 },
      { id: "lcb", label: "CB",  row: 5, col: 2 },
      { id: "rcb", label: "CB",  row: 5, col: 4 },
      { id: "rb",  label: "RB",  row: 5, col: 5 },
      { id: "gk",  label: "GK",  row: 7, col: 3 },
    ],
  },
  "4-4-2": {
    positions: [
      { id: "lst", label: "ST",  row: 1, col: 2 },
      { id: "rst", label: "ST",  row: 1, col: 4 },
      { id: "lm",  label: "LM",  row: 3, col: 1 },
      { id: "lcm", label: "CM",  row: 3, col: 2 },
      { id: "rcm", label: "CM",  row: 3, col: 4 },
      { id: "rm",  label: "RM",  row: 3, col: 5 },
      { id: "lb",  label: "LB",  row: 5, col: 1 },
      { id: "lcb", label: "CB",  row: 5, col: 2 },
      { id: "rcb", label: "CB",  row: 5, col: 4 },
      { id: "rb",  label: "RB",  row: 5, col: 5 },
      { id: "gk",  label: "GK",  row: 7, col: 3 },
    ],
  },
  "4-2-3-1": {
    positions: [
      { id: "st",  label: "ST",  row: 1, col: 3 },
      { id: "lam", label: "LAM", row: 2, col: 1 },
      { id: "cam", label: "CAM", row: 2, col: 3 },
      { id: "ram", label: "RAM", row: 2, col: 5 },
      { id: "ldm", label: "CDM", row: 4, col: 2 },
      { id: "rdm", label: "CDM", row: 4, col: 4 },
      { id: "lb",  label: "LB",  row: 5, col: 1 },
      { id: "lcb", label: "CB",  row: 5, col: 2 },
      { id: "rcb", label: "CB",  row: 5, col: 4 },
      { id: "rb",  label: "RB",  row: 5, col: 5 },
      { id: "gk",  label: "GK",  row: 7, col: 3 },
    ],
  },
  "3-5-2": {
    positions: [
      { id: "lst", label: "ST",  row: 1, col: 2 },
      { id: "rst", label: "ST",  row: 1, col: 4 },
      { id: "lwb", label: "LWB", row: 3, col: 1 },
      { id: "lcm", label: "CM",  row: 3, col: 2 },
      { id: "cm",  label: "CM",  row: 3, col: 3 },
      { id: "rcm", label: "CM",  row: 3, col: 4 },
      { id: "rwb", label: "RWB", row: 3, col: 5 },
      { id: "lcb", label: "CB",  row: 5, col: 2 },
      { id: "cb",  label: "CB",  row: 5, col: 3 },
      { id: "rcb", label: "CB",  row: 5, col: 4 },
      { id: "gk",  label: "GK",  row: 7, col: 3 },
    ],
  },
};

// ─── Utility ──────────────────────────────────────────────────────────────────
function formatEuros(amount) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── ClubFinanceHeader ────────────────────────────────────────────────────────
function ClubFinanceHeader({ remainingBudget, foreignPlayerCount, squadSize }) {
  const isOverBudget  = remainingBudget < 0;
  const isOverForeign = foreignPlayerCount > FOREIGN_PLAYER_LIMIT;
  const budgetUsedPct = Math.min(
    100,
    ((INITIAL_BUDGET - remainingBudget) / INITIAL_BUDGET) * 100
  );

  return (
    <div className="sticky top-0 z-20 w-full max-w-sm mx-auto bg-zinc-900/95 backdrop-blur-md border border-zinc-800 rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.5)] overflow-hidden">
      {/* Lime accent bar */}
      <div className="h-0.5 w-full bg-gradient-to-r from-lime-400/0 via-lime-400 to-lime-400/0" />

      <div className="flex items-stretch divide-x divide-zinc-800">
        {/* Budget cell */}
        <div className="flex-1 flex flex-col items-center justify-center gap-1 px-4 py-3">
          <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-zinc-500">
            Remaining Budget
          </span>
          <span
            className={`text-base font-black tracking-tight tabular-nums transition-colors duration-300 ${
              isOverBudget ? "text-red-500" : "text-lime-400"
            }`}
          >
            {formatEuros(remainingBudget)}
          </span>
          {/* Budget spend bar */}
          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mt-0.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isOverBudget
                  ? "bg-red-500"
                  : budgetUsedPct > 75
                  ? "bg-amber-400"
                  : "bg-lime-400"
              }`}
              style={{ width: `${budgetUsedPct}%` }}
            />
          </div>
          {isOverBudget && (
            <span className="text-[9px] font-bold text-red-400/80 tracking-widest uppercase flex items-center gap-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              Over budget
            </span>
          )}
        </div>

        {/* Right column: foreign count + squad size stacked */}
        <div className="flex-1 flex flex-col divide-y divide-zinc-800">
          {/* Foreign players */}
          <div className="flex-1 flex flex-col items-center justify-center gap-0.5 px-3 py-2">
            <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-zinc-500">
              Foreign
            </span>
            <span
              className={`text-sm font-black tabular-nums transition-colors duration-300 ${
                isOverForeign ? "text-amber-400" : "text-white"
              }`}
            >
              {foreignPlayerCount}
              <span className="text-zinc-600 text-xs font-bold">
                /{FOREIGN_PLAYER_LIMIT}
              </span>
            </span>
            {isOverForeign && (
              <span className="flex items-center gap-1 text-[8px] font-bold text-amber-400 tracking-widest uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse inline-block" />
                Over limit
              </span>
            )}
          </div>
          {/* Squad fill */}
          <div className="flex-1 flex flex-col items-center justify-center gap-0.5 px-3 py-2">
            <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-zinc-500">
              Squad
            </span>
            <span className="text-sm font-black tabular-nums text-white">
              {squadSize}
              <span className="text-zinc-600 text-xs font-bold">/11</span>
            </span>
          </div>
        </div>
      </div>

      {/* Warning strip */}
      {(isOverBudget || isOverForeign) && (
        <div
          className={`px-4 py-1.5 text-center text-[9px] font-bold tracking-widest uppercase ${
            isOverBudget && isOverForeign
              ? "bg-red-950/60 text-red-400"
              : isOverBudget
              ? "bg-red-950/60 text-red-400"
              : "bg-amber-950/60 text-amber-400"
          }`}
        >
          {isOverBudget && isOverForeign
            ? "⚠ Exceeds budget and foreign player limit"
            : isOverBudget
            ? "⚠ Squad exceeds available budget"
            : "⚠ Too many foreign players registered"}
        </div>
      )}
    </div>
  );
}

// ─── PlayerPickerModal ────────────────────────────────────────────────────────
/**
 * Bottom-sheet overlay for selecting a player for the active slot.
 *
 * Filtering strategy (two-stage):
 *   Stage 1 — position gate:  only players eligible for `activeSlot.label`
 *             (via POSITION_GROUP_MAP) are shown by default.
 *   Stage 2 — text search:    user can further narrow by name.
 *   Override — "Show all" toggle bypasses Stage 1 when the user explicitly
 *             wants to browse outside the default position group.
 *
 * Props:
 *   activeSlot       { id, label, row, col }
 *   currentPlayer    player already in slot, or null
 *   onSelect(player) commit a new selection
 *   onRemove()       clear current player + refund (handled in parent)
 *   onClose()        dismiss without changes
 */
function PlayerPickerModal({ activeSlot, currentPlayer, onSelect, onRemove, onClose, availablePlayers = [] }) {
  const [query,       setQuery]       = useState("");
  const [showAll,     setShowAll]     = useState(false);
  const [isRemoving,  setIsRemoving]  = useState(false); // brief loading state for UX
  const inputRef = useRef(null);

  // Auto-focus search on mount
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(t);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Stage 1: position gate
  const eligiblePlayers = useMemo(
    () => (showAll ? availablePlayers : getEligiblePlayers(activeSlot?.label, availablePlayers)),
    [showAll, activeSlot?.label, availablePlayers]
  );

  // Stage 2: text search on top of the position-gated list
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return eligiblePlayers;
    return eligiblePlayers.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.positions.some((pos) => pos.toLowerCase().includes(q))
    );
  }, [query, eligiblePlayers]);

  // How many players are hidden by the position gate
  const hiddenCount = availablePlayers.length - getEligiblePlayers(activeSlot?.label, availablePlayers).length;

  // Confirm-remove handler: brief visual delay so the button feels intentional
  const handleRemoveClick = () => {
    setIsRemoving(true);
    setTimeout(() => {
      onRemove();
      setIsRemoving(false);
    }, 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Select player for ${activeSlot?.label}`}
    >
      {/* Dim backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Bottom sheet / centred card */}
      <div
        className="relative w-full max-w-sm mx-auto bg-zinc-900 border border-zinc-700 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh]"
        style={{ fontFamily: "'DM Mono', 'Fira Code', monospace" }}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-zinc-700" />
        </div>

        {/* ── Modal header ──────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 pt-3 pb-4 border-b border-zinc-800">
          <div>
            <p className="text-[9px] font-bold tracking-[0.25em] uppercase text-zinc-500">
              Assigning to position
            </p>
            <h2 className="text-white font-black text-base tracking-widest uppercase flex items-center gap-2">
              {activeSlot?.label}
              <span className="text-zinc-600 text-xs font-normal tracking-normal">
                #{activeSlot?.id}
              </span>
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close player picker"
            className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-500 transition-all"
          >
            ✕
          </button>
        </div>

        {/* ── Remove Player block ───────────────────────────────────────────── */}
        {/*
          Shown ONLY when the slot is already filled.
          Uses a two-zone layout:
            Left  — player identity (name + price + nationality dot)
            Right — destructive "Remove Player" button, clearly red-coded
        */}
        {currentPlayer && (
          <div className="mx-5 mt-4 rounded-2xl border border-red-900/40 bg-red-950/20 overflow-hidden">
            {/* Label strip */}
            <div className="flex items-center gap-2 px-4 pt-3 pb-2">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-red-500/70">
                Current player — replacing will refund their fee
              </span>
            </div>

            {/* Player identity row */}
            <div className="flex items-center gap-3 px-4 pb-3">
              {/* Mini avatar */}
              <div className="relative w-9 h-9 rounded-full bg-lime-400/10 border border-lime-400/40 flex items-center justify-center flex-shrink-0">
                <span className="text-[10px] font-black text-lime-300 leading-none select-none">
                  {currentPlayer.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-zinc-900 ${
                    currentPlayer.isForeign ? "bg-sky-400" : "bg-emerald-400"
                  }`}
                />
              </div>

              {/* Name + price */}
              <div className="flex-1 min-w-0">
                <p className="text-white font-black text-sm truncate">{currentPlayer.name}</p>
                <p className="text-zinc-500 text-[10px] font-bold">
                  {formatEuros(currentPlayer.price)}
                  {" · "}
                  <span className={currentPlayer.isForeign ? "text-sky-400" : "text-emerald-400"}>
                    {currentPlayer.isForeign ? "Foreign" : "Domestic"}
                  </span>
                </p>
              </div>

              {/* Remove button — prominent, destructive styling */}
              <button
                onClick={handleRemoveClick}
                disabled={isRemoving}
                aria-label={`Remove ${currentPlayer.name} from this slot`}
                className={`
                  flex-shrink-0 flex items-center gap-1.5
                  px-3 py-2 rounded-xl
                  text-[10px] font-black tracking-widest uppercase
                  border transition-all duration-150 active:scale-95
                  ${isRemoving
                    ? "bg-red-900/40 border-red-800/40 text-red-600 cursor-not-allowed"
                    : "bg-red-600 border-red-500 text-white hover:bg-red-500 hover:border-red-400 shadow-[0_0_12px_rgba(220,38,38,0.4)] hover:shadow-[0_0_18px_rgba(220,38,38,0.6)]"
                  }
                `}
              >
                {/* Trash icon */}
                <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {isRemoving ? "…" : "Remove"}
              </button>
            </div>
          </div>
        )}

        {/* ── Search bar ────────────────────────────────────────────────────── */}
        <div className="px-5 pt-4 pb-2 sticky top-0 bg-zinc-900 z-10">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${activeSlot?.label} players…`}
              className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500/30 transition-all"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Result count + "Show all positions" toggle */}
          <div className="flex items-center justify-between mt-2">
            <p className="text-[9px] text-zinc-600 tracking-widest">
              {filtered.length} player{filtered.length !== 1 ? "s" : ""} found
              {!showAll && (
                <span className="text-zinc-700"> · {activeSlot?.label} eligible only</span>
              )}
            </p>

            {/* Only show the toggle if there ARE hidden players */}
            {hiddenCount > 0 && (
              <button
                onClick={() => { setShowAll((v) => !v); setQuery(""); }}
                className={`text-[9px] font-bold tracking-widest uppercase transition-colors ${
                  showAll
                    ? "text-lime-400 hover:text-lime-300"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {showAll ? "← Position only" : `Show all (${hiddenCount} more)`}
              </button>
            )}
          </div>
        </div>

        {/* ── Scrollable player list ─────────────────────────────────────────── */}
        <ul
          className="overflow-y-auto flex-1 px-5 pb-6 pt-2 flex flex-col gap-2"
          role="listbox"
          aria-label="Available players"
        >
          {filtered.length === 0 ? (
            <li className="flex flex-col items-center justify-center py-10 gap-3">
              <span className="text-3xl" aria-hidden="true">🔍</span>
              <p className="text-center text-zinc-600 text-xs tracking-widest">
                {query
                  ? `No ${showAll ? "" : activeSlot?.label + " "}players match "${query}"`
                  : `No eligible players for ${activeSlot?.label}`}
              </p>
              {!showAll && hiddenCount > 0 && (
                <button
                  onClick={() => { setShowAll(true); setQuery(""); }}
                  className="text-[10px] font-bold text-zinc-500 hover:text-zinc-300 underline underline-offset-2 tracking-widest uppercase transition-colors"
                >
                  Show all positions
                </button>
              )}
            </li>
          ) : (
            filtered.map((player) => {
              const isCurrentPlayer = currentPlayer?.id === player.id;
              return (
                <PlayerPickerCard
                  key={player.id}
                  player={player}
                  slotLabel={activeSlot?.label}
                  isSelected={isCurrentPlayer}
                  onSelect={() => !isCurrentPlayer && onSelect(player)}
                />
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}

// ─── PlayerPickerCard ─────────────────────────────────────────────────────────
/** Single row in the PlayerPickerModal list. */
function PlayerPickerCard({ player, isSelected, onSelect }) {
  return (
    <li
      role="option"
      aria-selected={isSelected}
      onClick={onSelect}
      className={`
        group flex items-center gap-3 px-4 py-3 rounded-xl border
        transition-all duration-150 select-none
        ${
          isSelected
            ? "bg-lime-400/15 border-lime-400/40 cursor-default"
            : "bg-zinc-800/60 border-zinc-700/60 hover:bg-zinc-800 hover:border-zinc-600 active:scale-[0.98] cursor-pointer"
        }
      `}
    >
      {/* Rating badge */}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-black transition-colors ${
          isSelected
            ? "bg-lime-400 text-zinc-900"
            : "bg-zinc-700 text-white group-hover:bg-zinc-600"
        }`}
      >
        {player.rating}
      </div>

      {/* Name & position */}
      <div className="flex-1 min-w-0">
        <p
          className={`font-black text-sm truncate ${
            isSelected ? "text-lime-300" : "text-white"
          }`}
        >
          {player.name}
        </p>
        <p className="text-[10px] text-zinc-500 font-bold tracking-widest uppercase">
          {player.position}
        </p>
      </div>

      {/* Foreign / Domestic badge */}
      <span
        className={`flex-shrink-0 text-[9px] font-bold tracking-widest uppercase px-2 py-1 rounded-full border ${
          player.isForeign
            ? "bg-sky-900/60 text-sky-400 border-sky-800/60"
            : "bg-zinc-700/60 text-zinc-400 border-zinc-600/60"
        }`}
      >
        {player.isForeign ? "Foreign" : "Domestic"}
      </span>

      {/* Price */}
      <span
        className={`flex-shrink-0 text-xs font-black tabular-nums ${
          isSelected ? "text-lime-400" : "text-zinc-300"
        }`}
      >
        {formatEuros(player.price)}
      </span>
    </li>
  );
}

// ─── FormationButton ──────────────────────────────────────────────────────────
function FormationButton({ name, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase
        border transition-all duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-400
        focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900
        ${
          isActive
            ? "bg-lime-400 text-zinc-900 border-lime-400 shadow-[0_0_14px_2px_rgba(163,230,53,0.45)]"
            : "bg-zinc-800/70 text-zinc-300 border-zinc-700 hover:border-lime-400/60 hover:text-lime-300"
        }
      `}
    >
      {name}
    </button>
  );
}

// ─── PlayerSlot ───────────────────────────────────────────────────────────────
/**
 * Renders:
 *   • Empty state  — dashed circle + position label
 *   • Filled state — solid lime ring + player initials + nationality dot + surname
 */
function PlayerSlot({ positionLabel, player, onClick }) {
  const isFilled = Boolean(player);

  return (
    <button
      onClick={onClick}
      aria-label={
        isFilled
          ? `${player.name} at ${positionLabel}. Tap to change.`
          : `Empty ${positionLabel}. Tap to assign a player.`
      }
      className="flex flex-col items-center gap-1 group focus:outline-none"
    >
      {/* Avatar ring */}
      <div
        className={`
          relative w-12 h-12 sm:w-14 sm:h-14 rounded-full
          flex items-center justify-center
          transition-all duration-200 active:scale-95
          ${
            isFilled
              ? "border-2 border-lime-400 bg-lime-400/10 shadow-[0_0_10px_2px_rgba(163,230,53,0.3)] group-hover:shadow-[0_0_16px_4px_rgba(163,230,53,0.4)]"
              : "border-2 border-dashed border-white/30 bg-white/5 backdrop-blur-sm group-hover:border-lime-400/70 group-hover:bg-lime-400/10 group-hover:shadow-[0_0_12px_2px_rgba(163,230,53,0.2)]"
          }
        `}
      >
        {isFilled ? (
          <>
            {/* Player initials */}
            <span className="text-[11px] font-black text-lime-300 leading-none select-none">
              {player.name
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")}
            </span>
            {/* Nationality status dot: sky = foreign, emerald = domestic */}
            <span
              className={`
                absolute -bottom-0.5 -right-0.5
                w-3 h-3 rounded-full border-2 border-zinc-950
                ${player.isForeign ? "bg-sky-400" : "bg-emerald-400"}
              `}
              aria-label={player.isForeign ? "Foreign" : "Domestic"}
            />
          </>
        ) : (
          /* Empty silhouette */
          <svg
            className="w-6 h-6 text-white/20 group-hover:text-lime-400/50 transition-colors duration-200"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="12" cy="7" r="4" />
            <path d="M12 14c-5 0-8 2.5-8 4v1h16v-1c0-1.5-3-4-8-4z" />
          </svg>
        )}
      </div>

      {/* Label: player surname (truncated) or position tag */}
      <span
        className={`
          max-w-[56px] truncate text-center block
          text-[9px] sm:text-[10px] font-black tracking-wider uppercase
          px-1.5 py-0.5 rounded-full transition-colors duration-200
          ${
            isFilled
              ? "text-lime-300 bg-lime-950/60"
              : "text-white/50 group-hover:text-lime-400 bg-black/30"
          }
        `}
      >
        {isFilled ? player.name.split(" ").at(-1) : positionLabel}
      </span>
    </button>
  );
}

// ─── PitchBackground ──────────────────────────────────────────────────────────
function PitchBackground() {
  return (
    <div className="absolute inset-0">
      {/* Alternating grass stripes */}
      <div className="absolute inset-0 flex flex-col">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex-1"
            style={{
              backgroundColor:
                i % 2 === 0 ? "rgba(22,101,52,1)" : "rgba(20,83,45,1)",
            }}
          />
        ))}
      </div>
      {/* SVG pitch markings */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 200 300"
        preserveAspectRatio="none"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
      >
        <rect x="8" y="8" width="184" height="284" />
        <line x1="8" y1="150" x2="192" y2="150" />
        <circle cx="100" cy="150" r="28" />
        <circle cx="100" cy="150" r="1.5" fill="rgba(255,255,255,0.35)" stroke="none" />
        <rect x="48" y="8" width="104" height="44" />
        <rect x="72" y="8" width="56" height="20" />
        <circle cx="100" cy="40" r="1.5" fill="rgba(255,255,255,0.35)" stroke="none" />
        <path d="M 76 52 A 28 28 0 0 1 124 52" />
        <rect x="48" y="248" width="104" height="44" />
        <rect x="72" y="272" width="56" height="20" />
        <circle cx="100" cy="260" r="1.5" fill="rgba(255,255,255,0.35)" stroke="none" />
        <path d="M 76 248 A 28 28 0 0 0 124 248" />
        <path d="M 8 20 A 12 12 0 0 1 20 8" />
        <path d="M 180 8 A 12 12 0 0 1 192 20" />
        <path d="M 8 280 A 12 12 0 0 0 20 292" />
        <path d="M 192 280 A 12 12 0 0 1 180 292" />
        <rect x="80" y="4" width="40" height="8" strokeWidth="2" />
        <rect x="80" y="288" width="40" height="8" strokeWidth="2" />
      </svg>
    </div>
  );
}

// ─── Pitch ────────────────────────────────────────────────────────────────────
function Pitch({ formation, squad, onSlotClick }) {
  const positions = FORMATIONS[formation].positions;

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.6)] border border-white/10"
      style={{ aspectRatio: "2 / 3" }}
    >
      <PitchBackground />
      <div
        className="absolute inset-0 grid"
        style={{
          gridTemplateRows: "repeat(7, 1fr)",
          gridTemplateColumns: "repeat(5, 1fr)",
          padding: "4% 2%",
        }}
      >
        {positions.map((pos) => (
          <div
            key={pos.id}
            className="flex items-center justify-center"
            style={{ gridRow: pos.row, gridColumn: pos.col }}
          >
            <PlayerSlot
              positionLabel={pos.label}
              player={squad[pos.id] ?? null}
              onClick={() => onSlotClick(pos)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Field ────────────────────────────────────────────────────────────────────
/** Pure presentation shell — no state, only props + callbacks. */
function Field({ activeFormation, onFormationChange, squad, onSlotClick }) {
  return (
    <div className="w-full flex flex-col items-center gap-5 px-4 pb-10">
      {/* Formation selector nav */}
      <nav
        aria-label="Formation selector"
        className="w-full max-w-sm bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 flex flex-wrap justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
      >
        {Object.keys(FORMATIONS).map((name) => (
          <FormationButton
            key={name}
            name={name}
            isActive={activeFormation === name}
            onClick={() => onFormationChange(name)}
          />
        ))}
      </nav>

      {/* Active formation divider */}
      <div className="flex items-center gap-3 w-full max-w-sm">
        <div className="flex-1 h-px bg-zinc-800" />
        <span className="text-lime-400 text-xs font-bold tracking-[0.25em] uppercase">
          {activeFormation}
        </span>
        <div className="flex-1 h-px bg-zinc-800" />
      </div>

      {/* Pitch */}
      <main className="w-full max-w-sm">
        <Pitch formation={activeFormation} squad={squad} onSlotClick={onSlotClick} />
      </main>

      {/* Dot legend */}
      <div className="flex items-center gap-5 text-[9px] font-bold tracking-widest uppercase text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
          Foreign
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          Domestic
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-dashed border-white/30" />
          Empty
        </span>
      </div>
    </div>
  );
}

// ─── SquadBuilderApp ──────────────────────────────────────────────────────────
/**
 * Root component — single source of truth for all application state.
 *
 * State inventory:
 *   squad               { [positionId]: PlayerObject }   — players on the pitch
 *   activeFormation     string                            — current tactical shape
 *   remainingBudget     number                            — € available to spend
 *   foreignPlayerCount  number                            — non-domestic players signed
 *   activeSlot          { id, label, row, col } | null   — slot being edited
 *   isPickerOpen        boolean                           — modal visibility
 *   players             Array                             — fetched from Supabase
 *   isLoadingPlayers    boolean                           — Supabase fetch state
 *   isSaving            boolean                           — save operation state
 */
export default function SquadBuilderApp() {
  const [squad,              setSquad]              = useState({});
  const [activeFormation,    setActiveFormation]    = useState("4-3-3");
  const [remainingBudget,    setRemainingBudget]    = useState(INITIAL_BUDGET);
  const [foreignPlayerCount, setForeignPlayerCount] = useState(0);
  const [activeSlot,         setActiveSlot]         = useState(null);
  const [isPickerOpen,       setIsPickerOpen]       = useState(false);
  const [players,            setPlayers]            = useState([]);
  const [isLoadingPlayers,   setIsLoadingPlayers]   = useState(true);
  const [isSaving,           setIsSaving]           = useState(false);
  const [saveMessage,        setSaveMessage]        = useState(null); // "success" | "error" | null

  // ── Fetch players from Supabase on mount ───────────────────────────────────
  useEffect(() => {
    const loadPlayers = async () => {
      setIsLoadingPlayers(true);
      try {
        const fetchedPlayers = await fetchPlayers();
        if (fetchedPlayers) {
          setPlayers(fetchedPlayers);
        } else {
          console.warn("[SquadBuilderApp] Failed to fetch players from Supabase");
        }
      } catch (err) {
        console.error("[SquadBuilderApp] Error loading players:", err);
      } finally {
        setIsLoadingPlayers(false);
      }
    };
    loadPlayers();
  }, []);

  // Derived: filled slots in the current formation
  const squadSize = useMemo(() => {
    const posIds = FORMATIONS[activeFormation].positions.map((p) => p.id);
    return posIds.filter((id) => squad[id]).length;
  }, [squad, activeFormation]);

  // ── handleSlotClick ────────────────────────────────────────────────────────
  const handleSlotClick = useCallback((position) => {
    console.log("[SquadBuilderApp] Slot clicked:", position);
    setActiveSlot(position);
    setIsPickerOpen(true);
  }, []);

  // ── handlePlayerSelect ─────────────────────────────────────────────────────
  /**
   * Assigns `player` to the currently active slot.
   *
   * Budget logic:
   *   1. If there is an existing player, refund their price.
   *   2. Deduct the incoming player's price.
   *   3. Adjust foreignPlayerCount by the net change in foreign players.
   */
  const handlePlayerSelect = useCallback(
    (player) => {
      if (!activeSlot) return;

      setSquad((prev) => {
        const existing = prev[activeSlot.id] ?? null;

        const refund        = existing ? existing.price : 0;
        const foreignDelta  =
          (existing?.isForeign ? -1 : 0) + (player.isForeign ? 1 : 0);

        // These setters are safe inside setState because React batches them
        setRemainingBudget((b) => b + refund - player.price);
        setForeignPlayerCount((c) => Math.max(0, c + foreignDelta));

        return { ...prev, [activeSlot.id]: player };
      });

      console.log(
        `[SquadBuilderApp] ${player.name} → ${activeSlot.label} (${activeSlot.id})`
      );

      setIsPickerOpen(false);
      setActiveSlot(null);
    },
    [activeSlot]
  );

  // ── handlePlayerRemove ─────────────────────────────────────────────────────
  /** Clears the active slot and refunds the player's transfer fee. */
  const handlePlayerRemove = useCallback(() => {
    if (!activeSlot) return;

    setSquad((prev) => {
      const existing = prev[activeSlot.id];
      if (!existing) return prev;

      setRemainingBudget((b) => b + existing.price);
      setForeignPlayerCount((c) =>
        Math.max(0, c - (existing.isForeign ? 1 : 0))
      );

      console.log(
        `[SquadBuilderApp] Removed ${existing.name} from ${activeSlot.label}`
      );

      const next = { ...prev };
      delete next[activeSlot.id];
      return next;
    });

    setIsPickerOpen(false);
    setActiveSlot(null);
  }, [activeSlot]);

  // ── handleFormationChange ──────────────────────────────────────────────────
  // Squad data is preserved across formation changes — position IDs shared
  // between formations (e.g. "gk", "lb") reuse their assigned players.
  const handleFormationChange = useCallback((newFormation) => {
    setActiveFormation(newFormation);
    console.log("[SquadBuilderApp] Formation →", newFormation);
  }, []);

  // ── handleSaveSquad ────────────────────────────────────────────────────────
  /** Save current squad to Supabase lineups table */
  const handleSaveSquad = useCallback(async () => {
    // Check if squad has at least 1 player
    if (Object.keys(squad).length === 0) {
      setSaveMessage("error");
      setTimeout(() => setSaveMessage(null), 3000);
      return;
    }

    setIsSaving(true);
    try {
      const { id, error } = await saveLineup(
        activeFormation,
        remainingBudget,
        squad,
        null // userId (for future auth integration)
      );

      if (error) {
        setSaveMessage("error");
        console.error("[SquadBuilderApp] Save failed:", error);
      } else {
        setSaveMessage("success");
        console.log("[SquadBuilderApp] Squad saved with ID:", id);
      }

      // Clear message after 3 seconds
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err) {
      console.error("[SquadBuilderApp] Save exception:", err);
      setSaveMessage("error");
      setTimeout(() => setSaveMessage(null), 3000);
    } finally {
      setIsSaving(false);
    }
  }, [activeFormation, remainingBudget, squad]);

  // ── closePicker ────────────────────────────────────────────────────────────
  const closePicker = useCallback(() => {
    setIsPickerOpen(false);
    setActiveSlot(null);
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen bg-zinc-950 flex flex-col items-center gap-4 pt-4"
      style={{ fontFamily: "'DM Mono', 'Fira Code', monospace" }}
    >
      {/* App header */}
      <header className="w-full max-w-sm px-4 flex flex-col items-center gap-1">
        <div className="flex items-center gap-2">
          <span className="text-lime-400 text-2xl" aria-hidden="true">⚽</span>
          <h1 className="text-white text-xl font-black tracking-[0.2em] uppercase">
            Squad<span className="text-lime-400">Builder</span>
          </h1>
        </div>
        <p className="text-zinc-500 text-[10px] tracking-widest uppercase">
          Tap a slot on the pitch to assign players
        </p>
      </header>

      {/* Sticky finance header */}
      <div className="w-full max-w-sm px-4">
        <ClubFinanceHeader
          remainingBudget={remainingBudget}
          foreignPlayerCount={foreignPlayerCount}
          squadSize={squadSize}
        />
      </div>

      {/* Pitch + formation controls */}
      {isLoadingPlayers ? (
        <div className="w-full max-w-sm px-4 py-12 flex flex-col items-center justify-center gap-3">
          <div className="text-4xl animate-bounce" aria-hidden="true">⚽</div>
          <p className="text-zinc-500 text-xs tracking-widest uppercase font-bold">
            Loading players from Supabase…
          </p>
        </div>
      ) : (
        <Field
          activeFormation={activeFormation}
          onFormationChange={handleFormationChange}
          squad={squad}
          onSlotClick={handleSlotClick}
        />
      )}

      {/* Player picker modal — rendered at root level to escape stacking contexts */}
      {isPickerOpen && activeSlot && (
        <PlayerPickerModal
          activeSlot={activeSlot}
          currentPlayer={squad[activeSlot.id] ?? null}
          onSelect={handlePlayerSelect}
          onRemove={handlePlayerRemove}
          onClose={closePicker}
          availablePlayers={players}
        />
      )}

      {/* Save Squad Button + Save Feedback ────────────────────────────────────── */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
        {/* Save message feedback */}
        {saveMessage && (
          <div
            className={`mb-3 px-4 py-2.5 rounded-xl text-xs font-bold tracking-widest uppercase text-center transition-all duration-300 ${
              saveMessage === "success"
                ? "bg-lime-500/20 text-lime-400 border border-lime-500/40"
                : "bg-red-500/20 text-red-400 border border-red-500/40"
            }`}
          >
            {saveMessage === "success"
              ? "✓ Squad saved to Supabase"
              : "✗ Add players before saving"}
          </div>
        )}

        {/* Save button */}
        <button
          onClick={handleSaveSquad}
          disabled={isSaving || isLoadingPlayers || Object.keys(squad).length === 0}
          className={`
            px-6 py-3 rounded-xl font-black tracking-widest uppercase text-sm
            border transition-all duration-200 active:scale-95
            flex items-center gap-2 whitespace-nowrap
            ${
              isSaving || isLoadingPlayers || Object.keys(squad).length === 0
                ? "bg-zinc-800 border-zinc-700 text-zinc-600 cursor-not-allowed"
                : "bg-gradient-to-r from-lime-500 to-lime-600 border-lime-400 text-zinc-900 hover:shadow-[0_0_20px_4px_rgba(163,230,53,0.4)] hover:to-lime-500"
            }
          `}
          aria-label="Save squad to Supabase"
        >
          {/* Save icon */}
          <svg
            className="w-4 h-4 flex-shrink-0"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
          </svg>
          {isSaving ? "Saving…" : "Save Squad"}
        </button>
      </div>
    </div>
  );
}