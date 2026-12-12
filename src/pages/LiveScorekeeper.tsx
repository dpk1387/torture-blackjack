import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Undo2,
  History,
  RotateCcw,
  Users,
  Plus,
  Minus,
  Check,
  X,
  Play,
  TableProperties,
} from 'lucide-react';
import RoundBreakdownTable from '@/components/poker/RoundBreakdownTable';
import {
  ScorekeeperLevel,
  ScorekeeperConfig,
  ScorekeeperState,
  LivePlayer,
  RoundEntry,
  createEmptyEntry,
  createInitialPlayers,
  formatSigned,
  previewPlayerRound,
  computeStandings,
  loadScorekeeperState,
  saveScorekeeperState,
} from '@/lib/liveScorekeeper';

const LEVEL_META: Record<ScorekeeperLevel, { label: string; desc: string }> = {
  0: { label: 'Level 0', desc: 'Head-to-head vs Dealer. Blackjack =-1 (beats 3+-card 21), Push =0, Loss/Bust +1.' },
  1: { label: 'Level 1', desc: 'All-table scoring, Fold (0) / Junk-Blind, Splits, Forfeits (LFS). Ranked by Score + FP.' },
  2: { label: 'Level 2', desc: 'Abs + Rel scoring (Push +0), Fold (0) / Junk-Blind, Floor (-3), Breakthroughs, Quad Splits, HFS reset. Ranked by FP then Score.' },
  3: { label: 'Level 3', desc: 'All Level 2 rules plus Press (2× Rel), Overbook (+1, no Two BJs), & Table Curse (+/-) in 7-step order.' },
};

function CounterButton({
  label,
  value,
  onChange,
  max = 4,
  accent = 'slate',
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  max?: number;
  accent?: 'emerald' | 'rose' | 'slate';
}) {
  const active = value > 0;
  const activeCls =
    accent === 'emerald'
      ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-200'
      : accent === 'rose'
        ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
        : 'border-slate-500 bg-[#2a2f37] text-white';

  return (
    <div
      className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
        active ? activeCls : 'border-[#2a2f37] bg-[#121417] text-slate-300'
      }`}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value <= 0}
        className="px-2 py-1.5 hover:text-white disabled:opacity-30 cursor-pointer"
        aria-label={`Decrease ${label}`}
      >
        <Minus size={12} />
      </button>
      <button
        type="button"
        onClick={() => onChange(value === 0 ? 1 : Math.min(max, value + 1))}
        className="px-1.5 py-1.5 font-semibold whitespace-nowrap cursor-pointer tabular-nums"
      >
        {label}
        {value > 0 ? ` ×${value}` : ''}
      </button>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="px-2 py-1.5 hover:text-white disabled:opacity-30 cursor-pointer"
        aria-label={`Increase ${label}`}
      >
        <Plus size={12} />
      </button>
    </div>
  );
}

export default function LiveScorekeeper() {
  const navigate = useNavigate();

  const saved = useMemo(() => loadScorekeeperState(), []);

  // Setup state
  const [level, setLevel] = useState<ScorekeeperLevel>(saved?.config.level ?? 2);
  const [playerCount, setPlayerCount] = useState<number>(saved?.config.playerCount ?? 5);
  const [names, setNames] = useState<string[]>(() =>
    Array.from({ length: 8 }, (_, i) => saved?.players?.[i]?.name || `P${i + 1}`)
  );
  const [lfs, setLfs] = useState<number>(saved?.config.lfs ?? 4);
  const [hfs, setHfs] = useState<number>(saved?.config.hfs ?? 7);
  const [standardFloor, setStandardFloor] = useState<number>(saved?.config.standardFloor ?? -3);

  // Active game state
  const [gameState, setGameState] = useState<ScorekeeperState | null>(
    saved?.phase === 'playing' ? saved : null
  );

  // Current round entry map keyed by seat (1..8)
  const [entries, setEntries] = useState<Record<number, RoundEntry>>(() => {
    const map: Record<number, RoundEntry> = {};
    for (let s = 1; s <= 8; s += 1) map[s] = createEmptyEntry();
    return map;
  });

  const [showHistory, setShowHistory] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [openBreakdownRound, setOpenBreakdownRound] = useState<number | null>(null);

  useEffect(() => {
    if (gameState) {
      saveScorekeeperState(gameState);
    }
  }, [gameState]);

  const resetEntries = () => {
    const map: Record<number, RoundEntry> = {};
    for (let s = 1; s <= 8; s += 1) map[s] = createEmptyEntry();
    setEntries(map);
  };

  const handleStart = () => {
    const cleanLfs = Math.max(1, Number(lfs) || 4);
    const cleanHfs = Math.max(cleanLfs + 1, Number(hfs) || 7);
    const cleanFloor = Number.isFinite(Number(standardFloor)) ? Number(standardFloor) : -3;
    const config: ScorekeeperConfig = {
      level,
      playerCount,
      lfs: cleanLfs,
      hfs: cleanHfs,
      standardFloor: level >= 2 ? cleanFloor : 0,
    };
    const nextState: ScorekeeperState = {
      phase: 'playing',
      config,
      round: 1,
      dealerSeat: 1,
      players: createInitialPlayers(names, playerCount, config.standardFloor),
      history: [],
    };
    setGameState(nextState);
    resetEntries();
  };

  const updateEntry = (seat: number, patch: Partial<RoundEntry>) => {
    setEntries((prev) => ({
      ...prev,
      [seat]: { ...prev[seat], ...patch },
    }));
  };

  const handleApplyRound = () => {
    if (!gameState) return;
    const { config, players, round, dealerSeat, history } = gameState;
    const summaries: Record<number, string> = {};

    const nextPlayers: LivePlayer[] = players.map((p) => {
      const entry = entries[p.seat] || createEmptyEntry();
      const preview = previewPlayerRound(p, entry, config, p.seat === dealerSeat);
      summaries[p.seat] = preview.summary;
      if (!preview.hasInput) return p;

      return {
        ...p,
        score: preview.endScore,
        fp: p.fp + preview.fpEarned,
        forfeitsDone: preview.nextForfeitsDone,
        armed: preview.nextArmed,
        activeFloor: preview.nextFloor,
        hfCount: p.hfCount + (preview.hfTriggered ? 1 : 0),
        breakthroughs: p.breakthroughs + (preview.breakthroughTriggered ? 1 : 0),
        junkBlind: preview.nextJunkBlind,
      };
    });

    const snapshot = {
      round,
      dealerSeat,
      playersBefore: players,
      dealerBefore: dealerSeat,
      entries: JSON.parse(JSON.stringify(entries)) as Record<number, RoundEntry>,
      summaries,
    };

    const nextDealer = (dealerSeat % config.playerCount) + 1;
    setGameState({
      ...gameState,
      round: round + 1,
      dealerSeat: nextDealer,
      players: nextPlayers,
      history: [...history, snapshot],
    });
    resetEntries();
  };

  const handleUndoRound = () => {
    if (!gameState || gameState.history.length === 0) return;
    const last = gameState.history[gameState.history.length - 1];
    setGameState({
      ...gameState,
      round: last.round,
      dealerSeat: last.dealerBefore,
      players: last.playersBefore,
      history: gameState.history.slice(0, -1),
    });
    setEntries(last.entries);
  };

  const handleResetToSetup = () => {
    setConfirmReset(false);
    saveScorekeeperState(null);
    setGameState(null);
    resetEntries();
  };

  // =========================================================================
  // SETUP VIEW
  // =========================================================================
  if (!gameState) {
    return (
      <div className="min-h-screen bg-[#121417] text-white p-4 sm:p-6 flex items-center justify-center">
        <div className="w-full max-w-2xl rounded-xl border border-[#2a2f37] bg-[#1a1d22] p-5 sm:p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#2a2f37]">
            <div>
              <h1 className="text-xl font-bold text-white">Live Table Scorekeeper</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Track live card-table scores on one screen without switching tabs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-2 rounded-lg border border-[#2a2f37] bg-[#121417] hover:bg-[#242a30] text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft size={14} /> Home
            </button>
          </div>

          {/* Level Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 block">Game Level</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {([0, 1, 2, 3] as ScorekeeperLevel[]).map((lvl) => {
                const selected = level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-emerald-500/70 bg-emerald-950/40 text-white'
                        : 'border-[#2a2f37] bg-[#121417] hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="text-sm font-bold">{LEVEL_META[lvl].label}</div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                      {LEVEL_META[lvl].desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Players Count & Names */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Users size={14} className="text-emerald-400" /> Players ({playerCount})
              </label>
              <div className="inline-flex items-center rounded-lg border border-[#2a2f37] bg-[#121417]">
                <button
                  type="button"
                  onClick={() => setPlayerCount((c) => Math.max(2, c - 1))}
                  disabled={playerCount <= 2}
                  className="px-3 py-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Minus size={13} />
                </button>
                <span className="px-3 text-xs font-bold tabular-nums">{playerCount}</span>
                <button
                  type="button"
                  onClick={() => setPlayerCount((c) => Math.min(8, c + 1))}
                  disabled={playerCount >= 8}
                  className="px-3 py-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Array.from({ length: playerCount }, (_, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={names[idx]}
                  maxLength={16}
                  placeholder={`P${idx + 1}`}
                  onChange={(e) => {
                    const next = [...names];
                    next[idx] = e.target.value;
                    setNames(next);
                  }}
                  className="px-3 py-2 rounded-lg border border-[#2a2f37] bg-[#121417] text-xs font-semibold text-white focus:outline-none focus:border-emerald-500/60"
                />
              ))}
            </div>
          </div>

          {/* Thresholds */}
          {level > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Lowest Forfeit Score (LFS)
                </label>
                <input
                  type="number"
                  min={1}
                  value={lfs}
                  onChange={(e) => setLfs(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#2a2f37] bg-[#121417] text-xs font-bold text-white tabular-nums focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              {level >= 2 && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Highest Forfeit Score (HFS)
                    </label>
                    <input
                      type="number"
                      min={2}
                      value={hfs}
                      onChange={(e) => setHfs(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-[#2a2f37] bg-[#121417] text-xs font-bold text-white tabular-nums focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Standard Floor
                    </label>
                    <input
                      type="number"
                      max={0}
                      value={standardFloor}
                      onChange={(e) => setStandardFloor(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-[#2a2f37] bg-[#121417] text-xs font-bold text-white tabular-nums focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleStart}
            className="w-full py-3 px-4 rounded-xl bg-[#4a5a4a] hover:bg-[#5a6a5a] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
          >
            <Play size={16} /> Start Live Scorekeeper
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PLAYING VIEW
  // =========================================================================
  const { config, round, dealerSeat, players, history } = gameState;
  const standings = computeStandings(players, config.level);
  const rankMap: Record<number, number> = {};
  standings.forEach((p, idx) => {
    rankMap[p.seat] = idx + 1;
  });

  const anyInputEntered = players.some((p) => {
    const entry = entries[p.seat] || createEmptyEntry();
    return previewPlayerRound(p, entry, config, p.seat === dealerSeat).hasInput;
  });

  return (
    <div className="min-h-screen bg-[#121417] text-white pb-24">
      {/* Top Bar */}
      <header className="border-b border-[#2a2f37] bg-[#1a1d22] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-lg border border-[#2a2f37] bg-[#121417] hover:bg-[#242a30] text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft size={14} /> Home
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white leading-tight">
                Live Scorekeeper
              </h1>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 tabular-nums">
                <span>Level {config.level}</span>
                <span aria-hidden="true">·</span>
                <span>Round {round}</span>
                {config.level > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>LFS {config.lfs}</span>
                  </>
                )}
                {config.level >= 2 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>HFS {config.hfs}</span>
                    <span aria-hidden="true">·</span>
                    <span>Floor {config.standardFloor}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndoRound}
              disabled={history.length === 0}
              className="px-3 py-1.5 rounded-lg border border-[#2a2f37] bg-[#121417] hover:bg-[#242a30] disabled:opacity-40 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Undo2 size={13} /> Undo
            </button>
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className="px-3 py-1.5 rounded-lg border border-[#2a2f37] bg-[#121417] hover:bg-[#242a30] text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History size={13} /> Log ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 rounded-lg border border-[#2a2f37] bg-[#121417] hover:border-rose-500/50 hover:text-rose-300 text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-6">
        {/* Live Standings Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {players.map((p) => {
            const isDealer = p.seat === dealerSeat;
            const scoreColor =
              p.score < 0
                ? 'text-emerald-400'
                : p.score >= config.lfs && config.level > 0
                  ? 'text-rose-400'
                  : p.score > 0
                    ? 'text-amber-300'
                    : 'text-white';

            return (
              <div
                key={p.seat}
                className={`rounded-xl border p-3.5 transition-colors ${
                  isDealer
                    ? 'border-amber-500/60 bg-[#1e2227]'
                    : 'border-[#2a2f37] bg-[#1a1d22]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                      Rank #{rankMap[p.seat]}
                      {isDealer ? ' · D (Dealer)' : ''}
                    </div>
                  </div>
                  <div className={`text-2xl font-extrabold tabular-nums leading-none ${scoreColor}`}>
                    {formatSigned(p.score)}
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#2a2f37] flex items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
                  <span>
                    {config.level === 0
                      ? 'Head-to-Head'
                      : `${p.fp} FP${config.level === 1 ? ` · Sum ${formatSigned(p.score + p.fp)}` : ''}${p.armed ? ' · Armed' : ''}${p.junkBlind ? ' · Junk-Blind' : ''}${
                          config.level >= 2 ? ` · Floor ${p.activeFloor}` : ''
                        }`}
                  </span>
                  {!isDealer && (
                    <button
                      type="button"
                      onClick={() => setGameState({ ...gameState, dealerSeat: p.seat })}
                      className="text-amber-300/80 hover:text-amber-200 font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Make Dealer
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Round N Entry List (All Players on One Screen) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">
              Round {round} Scoring
            </h2>
            <button
              type="button"
              onClick={resetEntries}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Clear Round Inputs
            </button>
          </div>

          <div className="space-y-2.5">
            {players.map((p) => {
              const isDealer = p.seat === dealerSeat;
              const entry = entries[p.seat] || createEmptyEntry();
              const preview = previewPlayerRound(p, entry, config, isDealer);

              return (
                <div
                  key={p.seat}
                  className="rounded-xl border border-[#2a2f37] bg-[#1a1d22] p-4 space-y-3"
                >
                  {/* Player Header + Projected Score */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#2a2f37]">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <span>{p.name}</span>
                      {isDealer && (
                        <span className="text-xs font-semibold text-amber-300">
                          · D
                        </span>
                      )}
                      {config.level > 0 && p.junkBlind && (
                        <span className="text-[11px] font-semibold text-amber-300/90">
                          · Junk-Blind
                        </span>
                      )}
                    </div>

                    <div className="text-xs tabular-nums flex flex-wrap items-center gap-2 text-slate-300">
                      <span>
                        {formatSigned(p.score)} →{' '}
                        <strong
                          className={
                            preview.endScore < 0
                              ? 'text-emerald-400'
                              : preview.endScore >= config.lfs && config.level > 0
                                ? 'text-rose-400'
                                : 'text-white'
                          }
                        >
                          {formatSigned(preview.endScore)}
                        </strong>
                      </span>
                      {preview.fpEarned > 0 && (
                        <span className="text-amber-300 font-bold">
                          · +{preview.fpEarned} FP (Forfeit!)
                        </span>
                      )}
                      {preview.breakthroughTriggered && (
                        <span className="text-emerald-300 font-bold">
                          · Breakthrough (Floor {preview.nextFloor})
                        </span>
                      )}
                      {preview.hfTriggered && (
                        <span className="text-rose-400 font-bold">· HF Triggered (=0)</span>
                      )}
                    </div>
                  </div>

                  {/* Level 0 Controls */}
                  {config.level === 0 && (
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ['blackjack', 'Blackjack (=-1)'],
                          ['push', 'Push (=0)'],
                          ['loss', 'Loss (+1)'],
                          ['bust', 'Bust (+1)'],
                        ] as const
                      ).map(([key, label]) => {
                        const active = entry.l0Outcome === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              updateEntry(p.seat, {
                                l0Outcome: active ? 'none' : key,
                              })
                            }
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Level 1 Controls */}
                  {config.level === 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {!isDealer && (
                        <button
                          type="button"
                          disabled={p.score < 0}
                          title={p.score < 0 ? 'Cannot fold with a negative score' : 'Fold (0 change, Junk-Blind next round)'}
                          onClick={() =>
                            updateEntry(p.seat, {
                              folded: !entry.folded,
                              l1Abs: 'none',
                              l1BjCount: 0,
                              l1WinCount: 0,
                              l1LossCount: 0,
                              l1BustCount: 0,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                            entry.folded
                              ? 'border-amber-500 bg-amber-950/50 text-amber-200'
                              : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          Fold (0)
                        </button>
                      )}

                      {!entry.folded && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateEntry(p.seat, {
                                folded: false,
                                l1Abs: entry.l1Abs === 'push' ? 'none' : 'push',
                                l1BjCount: 0,
                                l1WinCount: 0,
                              })
                            }
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                              entry.l1Abs === 'push'
                                ? 'border-sky-500 bg-sky-950/50 text-sky-200'
                                : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            Push (=0)
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateEntry(p.seat, {
                                folded: false,
                                l1Abs: entry.l1Abs === 'split_sweep' ? 'none' : 'split_sweep',
                                l1BjCount: 0,
                                l1WinCount: 0,
                                l1LossCount: 0,
                                l1BustCount: 0,
                              })
                            }
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                              entry.l1Abs === 'split_sweep'
                                ? 'border-emerald-500 bg-emerald-950/50 text-emerald-200'
                                : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            Split Sweep (=-3)
                          </button>

                          <CounterButton
                            label="BJ (=-2)"
                            value={entry.l1BjCount}
                            max={2}
                            accent="emerald"
                            onChange={(v) =>
                              updateEntry(p.seat, {
                                folded: false,
                                l1BjCount: v,
                                l1Abs: v > 0 || entry.l1WinCount > 0 ? 'score' : 'none',
                              })
                            }
                          />

                          <CounterButton
                            label="Win (=-1)"
                            value={entry.l1WinCount}
                            max={2}
                            accent="emerald"
                            onChange={(v) =>
                              updateEntry(p.seat, {
                                folded: false,
                                l1WinCount: v,
                                l1Abs: v > 0 || entry.l1BjCount > 0 ? 'score' : 'none',
                              })
                            }
                          />

                          <CounterButton
                            label="Loss (+1)"
                            value={entry.l1LossCount}
                            max={2}
                            accent="rose"
                            onChange={(v) => updateEntry(p.seat, { folded: false, l1LossCount: v })}
                          />

                          <CounterButton
                            label="Bust (+1)"
                            value={entry.l1BustCount}
                            max={2}
                            accent="rose"
                            onChange={(v) => updateEntry(p.seat, { folded: false, l1BustCount: v })}
                          />
                        </>
                      )}
                    </div>
                  )}

                  {/* Level 2 & 3 Controls */}
                  {config.level >= 2 && (
                    <div className="space-y-3">
                      {config.level === 3 && !entry.folded && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-fuchsia-300 mr-1 whitespace-nowrap">
                            Level 3:
                          </span>
                          <button
                            type="button"
                            disabled={p.score <= config.standardFloor}
                            title={
                              p.score <= config.standardFloor
                                ? `Cannot Press at or below Standard Floor (${config.standardFloor})`
                                : 'Double Relative (+/-) score modifiers this round'
                            }
                            onClick={() => updateEntry(p.seat, { pressed: !entry.pressed })}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                              entry.pressed
                                ? 'border-fuchsia-500 bg-fuchsia-950/60 text-fuchsia-200'
                                : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            Press (2× Rel)
                          </button>
                          {!isDealer && (
                            <button
                              type="button"
                              title="Overbook (+1 score penalty, disables Two Blackjacks breakthrough)"
                              onClick={() =>
                                updateEntry(p.seat, {
                                  overbooked: !entry.overbooked,
                                  l2Abs: !entry.overbooked && entry.l2Abs === 'two_bjs' ? 'none' : entry.l2Abs,
                                })
                              }
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                entry.overbooked
                                  ? 'border-amber-500 bg-amber-950/60 text-amber-200'
                                  : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                              }`}
                            >
                              Overbook (+1)
                            </button>
                          )}
                          <div
                            className={`inline-flex items-center rounded-lg border text-xs ${
                              (entry.curseDelta || 0) > 0
                                ? 'border-purple-500/60 bg-purple-950/60 text-purple-200'
                                : (entry.curseDelta || 0) < 0
                                  ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-200'
                                  : 'border-[#2a2f37] bg-[#121417] text-slate-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateEntry(p.seat, {
                                  curseDelta: Math.max(-4, (entry.curseDelta || 0) - 1),
                                })
                              }
                              disabled={(entry.curseDelta || 0) <= -4}
                              className="px-2 py-1.5 hover:text-white disabled:opacity-30 cursor-pointer"
                              aria-label="Decrease Curse"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="px-2 py-1.5 font-semibold whitespace-nowrap tabular-nums">
                              Curse {formatSigned(entry.curseDelta || 0)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateEntry(p.seat, {
                                  curseDelta: Math.min(8, (entry.curseDelta || 0) + 1),
                                })
                              }
                              disabled={(entry.curseDelta || 0) >= 8}
                              className="px-2 py-1.5 hover:text-white disabled:opacity-30 cursor-pointer"
                              aria-label="Increase Curse"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Row A: Fold & Absolute (=) Base Reset */}
                      <div className="flex flex-wrap items-center gap-2">
                        {!isDealer && (
                          <button
                            type="button"
                            disabled={p.score < 0}
                            title={p.score < 0 ? 'Cannot fold with a negative score' : 'Fold (0 change, Junk-Blind next round)'}
                            onClick={() =>
                              updateEntry(p.seat, {
                                ...createEmptyEntry(),
                                folded: !entry.folded,
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                              entry.folded
                                ? 'border-amber-500 bg-amber-950/50 text-amber-200'
                                : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            Fold (0)
                          </button>
                        )}

                        {!entry.folded && (
                          <>
                            <span className="text-[11px] font-semibold text-sky-300 mr-1 whitespace-nowrap">
                              Base (=):
                            </span>
                            {(
                              [
                                ['none', 'Carry Prev'],
                                ['split_sweep', 'Split Sweep (=-3)'],
                                ['two_bjs', 'Two Blackjacks (=-4)'],
                                ['quad', 'Quad Split'],
                              ] as const
                            ).map(([key, label]) => {
                              const active = entry.l2Abs === key;
                              const isOverbookBlocked =
                                (key === 'two_bjs' || key === 'split_sweep') && config.level === 3 && !isDealer && Boolean(entry.overbooked);
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  disabled={isOverbookBlocked}
                                  title={
                                    isOverbookBlocked
                                      ? key === 'two_bjs'
                                        ? 'Overbooking cannot achieve Two Blackjacks (=-4)'
                                        : 'Overbooking is excluded from Split Sweep (=-3)'
                                      : undefined
                                  }
                                  onClick={() =>
                                    updateEntry(p.seat, {
                                      folded: false,
                                      l2Abs: key,
                                      bjTier: key === 'none' ? entry.bjTier : 'none',
                                      bjCount: key === 'none' ? entry.bjCount : 1,
                                      dealerNoBjWin: key === 'none' ? entry.dealerNoBjWin : false,
                                      doubleWinCount: key === 'none' ? entry.doubleWinCount : 0,
                                      winCount: key === 'none' ? entry.winCount : 0,
                                      doublePushCount: key === 'none' ? entry.doublePushCount : 0,
                                      pushCount: key === 'none' ? entry.pushCount : 0,
                                      doubleBustCount: key === 'none' ? entry.doubleBustCount : 0,
                                      bustCount: key === 'none' ? entry.bustCount : 0,
                                      loseNoBjDealer: key === 'none' ? entry.loseNoBjDealer : false,
                                      doubleLossCount: key === 'none' ? entry.doubleLossCount : 0,
                                      lossCount: key === 'none' ? entry.lossCount : 0,
                                      quadW: key === 'quad' ? entry.quadW : 0,
                                      quadP: key === 'quad' ? entry.quadP : 0,
                                      quadL: key === 'quad' ? entry.quadL : 0,
                                      quadBonus: key === 'quad' ? entry.quadBonus : 'none',
                                    })
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                    active
                                      ? 'border-sky-500 bg-sky-950/60 text-sky-200'
                                      : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}

                            {entry.l2Abs === 'quad' && (
                              <div className="flex flex-wrap items-center gap-2 pl-2">
                                <CounterButton
                                  label="W"
                                  value={entry.quadW}
                                  max={4 - entry.quadP - entry.quadL}
                                  accent="emerald"
                                  onChange={(v) =>
                                    updateEntry(p.seat, {
                                      quadW: v,
                                      quadBonus: v === 4 ? entry.quadBonus : 'none',
                                    })
                                  }
                                />
                                <CounterButton
                                  label="P"
                                  value={entry.quadP}
                                  max={4 - entry.quadW - entry.quadL}
                                  onChange={(v) =>
                                    updateEntry(p.seat, { quadP: v, quadBonus: 'none' })
                                  }
                                />
                                <CounterButton
                                  label="L"
                                  value={entry.quadL}
                                  max={4 - entry.quadW - entry.quadP}
                                  accent="rose"
                                  onChange={(v) =>
                                    updateEntry(p.seat, { quadL: v, quadBonus: 'none' })
                                  }
                                />
                                {entry.quadW === 4 && entry.quadP === 0 && entry.quadL === 0 && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateEntry(p.seat, {
                                          quadBonus: entry.quadBonus === 'apex' ? 'none' : 'apex',
                                        })
                                      }
                                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                        entry.quadBonus === 'apex'
                                          ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                          : 'border-[#2a2f37] bg-[#121417] text-slate-300'
                                      }`}
                                    >
                                      Apex (=-7)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateEntry(p.seat, {
                                          quadBonus: entry.quadBonus === 'god' ? 'none' : 'god',
                                        })
                                      }
                                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                        entry.quadBonus === 'god'
                                          ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                          : 'border-[#2a2f37] bg-[#121417] text-slate-300'
                                      }`}
                                    >
                                      God (=-8)
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {!entry.folded && entry.l2Abs === 'none' && (
                        <>
                          {/* Row B: Blackjack Tier (Mutually Exclusive) */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold text-emerald-300 mr-1 whitespace-nowrap">
                              Blackjack (+/-):
                            </span>
                            {(
                              [
                                ['none', 'None'],
                                ['sole_bj', 'Sole BJ (-3)'],
                                ['bj', 'BJ (-2)'],
                              ] as const
                            ).map(([key, label]) => {
                              const active = entry.bjTier === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() =>
                                    updateEntry(p.seat, {
                                      bjTier: active ? 'none' : key,
                                      l2Abs: key !== 'none' && entry.l2Abs === 'two_bjs' ? 'none' : entry.l2Abs,
                                      bjCount: key === 'bj' ? Math.max(1, entry.bjCount) : 1,
                                    })
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                    active
                                      ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                      : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                            {entry.bjTier === 'bj' && (
                              <CounterButton
                                label="Count"
                                value={entry.bjCount}
                                max={2}
                                accent="emerald"
                                onChange={(v) =>
                                  updateEntry(p.seat, {
                                    bjCount: v,
                                    bjTier: v === 0 ? 'none' : 'bj',
                                  })
                                }
                              />
                            )}
                          </div>

                          {/* Row C: Wins, Busts, Losses (+/-) */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-400 mr-1 whitespace-nowrap">
                              Results (+/-):
                            </span>

                            {isDealer ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEntry(p.seat, { dealerNoBjWin: !entry.dealerNoBjWin })
                                }
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                  entry.dealerNoBjWin
                                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                    : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                Dealer No-BJ Win (-2)
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEntry(p.seat, { loseNoBjDealer: !entry.loseNoBjDealer })
                                }
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                  entry.loseNoBjDealer
                                    ? 'border-rose-500 bg-rose-950/60 text-rose-200'
                                    : 'border-[#2a2f37] bg-[#121417] text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                Lose No-BJ Dealer (+2)
                              </button>
                            )}

                            <CounterButton
                              label="2× Win (-2)"
                              value={entry.doubleWinCount}
                              max={2}
                              accent="emerald"
                              onChange={(v) => updateEntry(p.seat, { doubleWinCount: v })}
                            />
                            <CounterButton
                              label="Win (-1)"
                              value={entry.winCount}
                              max={2}
                              accent="emerald"
                              onChange={(v) => updateEntry(p.seat, { winCount: v })}
                            />
                            <CounterButton
                              label="Push (+0)"
                              value={entry.pushCount}
                              max={4}
                              onChange={(v) => updateEntry(p.seat, { pushCount: v, doublePushCount: 0 })}
                            />
                            <CounterButton
                              label="2× Bust (+1)"
                              value={entry.doubleBustCount}
                              max={2}
                              accent="rose"
                              onChange={(v) => updateEntry(p.seat, { doubleBustCount: v })}
                            />
                            <CounterButton
                              label="Bust (+1)"
                              value={entry.bustCount}
                              max={2}
                              accent="rose"
                              onChange={(v) => updateEntry(p.seat, { bustCount: v })}
                            />
                            <CounterButton
                              label="2× Loss (+1)"
                              value={entry.doubleLossCount}
                              max={2}
                              accent="rose"
                              onChange={(v) => updateEntry(p.seat, { doubleLossCount: v })}
                            />
                            <CounterButton
                              label="Loss (+1)"
                              value={entry.lossCount}
                              max={2}
                              accent="rose"
                              onChange={(v) => updateEntry(p.seat, { lossCount: v })}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Bottom Sticky Submit Bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 border-t border-[#2a2f37] bg-[#1a1d22]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-400 truncate">
            {anyInputEntered
              ? `Ready to record Round ${round} scores`
              : `Select outcomes above for Round ${round}`}
          </div>
          <button
            type="button"
            onClick={handleApplyRound}
            disabled={!anyInputEntered}
            className="px-5 py-2.5 rounded-xl bg-[#4a5a4a] hover:bg-[#5a6a5a] disabled:opacity-40 text-white text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors"
          >
            <Check size={16} /> Apply Round {round}
          </button>
        </div>
      </div>

      {/* Round History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1a1d22] border border-[#2a2f37] rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#2a2f37] flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Round History</h3>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2a2f37] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No rounds recorded yet.
                </p>
              ) : (
                [...history].reverse().map((snap) => (
                  <div
                    key={snap.round}
                    className="rounded-xl border border-[#2a2f37] bg-[#121417] p-3.5 space-y-2"
                  >
                    <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
                      <span>Round {snap.round}</span>
                      <span className="text-amber-300">
                        Dealer:{' '}
                        {snap.playersBefore.find((p) => p.seat === snap.dealerSeat)?.name ||
                          `P${snap.dealerSeat}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {snap.playersBefore.map((p) => (
                        <div key={p.seat} className="text-slate-400 truncate">
                          <span className="text-slate-200 font-semibold">{p.name}:</span>{' '}
                          {snap.summaries[p.seat] || '—'}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirm Modal */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1a1d22] border border-[#2a2f37] rounded-2xl p-5 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Reset Live Scorekeeper?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will clear all current scores and round history and return to setup.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-[#2a2f37] hover:bg-[#363c45] text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetToSetup}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Reset Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
