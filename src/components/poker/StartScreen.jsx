import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Clock, Users, Spade, Trash2, FolderOpen, Calendar, Eye, Bot, Download, FileSpreadsheet, ClipboardList, X, Zap, ArrowLeft, ChevronRight } from 'lucide-react';
import {
  getBotsSessions,
  deleteBotsSession,
  clearBotsSessions,
  subscribeBotsSessions,
} from '@/lib/botsSessionsStore';
import { BOT_DIFFICULTIES } from '@/lib/bots';
import BotsSessionModal from '@/components/poker/BotsSessionModal';
import { downloadScoreSheet, GAME_SHEETS_CATALOG } from '@/lib/scoreSheetsDownload';

function formatScore(val) {
  const n = Number(val) || 0;
  return n > 0 ? `+${n}` : String(n);
}

export default function StartScreen() {
  const navigate = useNavigate();

  // Tabs for Saved Sessions section: 'bot_sessions' | 'in_progress' | 'completed'
  const [sessionTab, setSessionTab] = useState('bot_sessions');
  const [botSessions, setBotSessions] = useState(() => getBotsSessions());
  const [viewingSession, setViewingSession] = useState(null);
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [selectedSheetGame, setSelectedSheetGame] = useState(null);
  const [showVariantModal, setShowVariantModal] = useState(false);

  useEffect(() => {
    setBotSessions(getBotsSessions());
    const unsub = subscribeBotsSessions(() => {
      setBotSessions(getBotsSessions());
    });
    return () => unsub();
  }, []);

  const inProgressSessions = useMemo(
    () => botSessions.filter((s) => s.status !== 'complete'),
    [botSessions]
  );
  const completedSessions = useMemo(
    () => botSessions.filter((s) => s.status === 'complete'),
    [botSessions]
  );

  const displayedSessions = sessionTab === 'in_progress'
    ? inProgressSessions
    : sessionTab === 'completed'
      ? completedSessions
      : botSessions;

  const handleResumeBotSession = (id) => {
    navigate(`/bots?sessionId=${encodeURIComponent(id)}`);
  };

  const handleDeleteBotSession = (id, e) => {
    if (e) e.stopPropagation();
    const target = botSessions.find((s) => s.id === id);
    setPendingConfirm({
      title: 'Delete bot session?',
      message: `"${target?.sessionName || 'This bot session'}" will be permanently deleted.`,
      confirmLabel: 'Delete session',
      onConfirm: () => deleteBotsSession(id),
    });
  };

  const handleClearCurrentTab = () => {
    if (displayedSessions.length === 0) return;
    const label =
      sessionTab === 'in_progress'
        ? 'in-progress bot sessions'
        : sessionTab === 'completed'
          ? 'completed bot sessions'
          : 'bot sessions';
    setPendingConfirm({
      title: `Clear all ${label}?`,
      message: `All ${displayedSessions.length} saved ${label} will be permanently deleted.`,
      confirmLabel: 'Clear all',
      onConfirm: () => {
        if (sessionTab === 'in_progress') {
          clearBotsSessions((s) => s.status !== 'complete');
        } else if (sessionTab === 'completed') {
          clearBotsSessions((s) => s.status === 'complete');
        } else {
          clearBotsSessions();
        }
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#121417] flex items-center justify-center p-6 relative">
      <div className="w-full max-w-2xl">
        {/* Header with Title */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Spade size={24} className="text-emerald-400 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold text-white">
                Torture Blackjack
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Play Torture Blackjack against AI bots or resume a saved session.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSheetsModal(true)}
            className="px-3.5 py-2 rounded-lg border border-[#2a2f37] bg-[#1a1d22] hover:bg-[#242a30] hover:border-emerald-500/50 text-slate-200 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-400 shrink-0" />
            <span>Score Sheets</span>
          </button>
        </div>

        {/* Primary Action Buttons */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => setShowVariantModal(true)}
            className="flex-1 rounded-xl bg-[#4a5a4a] hover:bg-[#5a6a5a] text-white py-3.5 px-4 flex items-center justify-center gap-2 font-semibold cursor-pointer shadow-lg transition-colors text-sm whitespace-nowrap"
          >
            <Play size={18} /> Start Game
          </button>
          <button
            type="button"
            disabled
            title="Go Mode is currently disabled"
            className="sm:w-auto rounded-xl border border-[#2a2f37] bg-[#16191e] text-slate-500 opacity-60 cursor-not-allowed py-3.5 px-4 flex items-center justify-center gap-2 font-semibold shadow-lg text-sm whitespace-nowrap shrink-0"
          >
            <Zap size={16} className="text-slate-500" />
            <span>Go Mode</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 font-bold uppercase">
              Disabled
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/scorekeeper')}
            className="sm:w-auto rounded-xl border border-[#2a2f37] bg-[#1a1d22] hover:bg-[#242a30] hover:border-emerald-500/50 text-slate-100 py-3.5 px-5 flex items-center justify-center gap-2 font-semibold cursor-pointer shadow-lg transition-colors text-sm whitespace-nowrap shrink-0"
          >
            <ClipboardList size={17} className="text-emerald-400" /> Live Scorekeeper
          </button>
        </div>

        {/* Saved Sessions Section with Tabs */}
        <div className="rounded-xl border border-[#2a2f37] bg-[#1a1d22] p-4 shadow-xl">
          {/* Segmented Control Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-[#2a2f37]">
            <div className="flex flex-wrap items-center gap-1 bg-[#121417] p-1 rounded-lg border border-[#2a2f37]">
              <button
                type="button"
                onClick={() => setSessionTab('bot_sessions')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  sessionTab === 'bot_sessions'
                    ? 'bg-[#2a2f37] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Bot size={13} /> Bot Sessions {botSessions.length > 0 ? `(${botSessions.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setSessionTab('in_progress')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  sessionTab === 'in_progress'
                    ? 'bg-[#2a2f37] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Clock size={13} /> In Progress {inProgressSessions.length > 0 ? `(${inProgressSessions.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setSessionTab('completed')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  sessionTab === 'completed'
                    ? 'bg-[#2a2f37] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FolderOpen size={13} /> Complete Sessions {completedSessions.length > 0 ? `(${completedSessions.length})` : ''}
              </button>
            </div>

            {displayedSessions.length > 0 && (
              <button
                type="button"
                onClick={handleClearCurrentTab}
                className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                title="Clear saved sessions in this tab"
              >
                <Trash2 size={12} /> Clear all
              </button>
            )}
          </div>

          {/* Session List */}
          <div className="space-y-2.5">
            {displayedSessions.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                {sessionTab === 'in_progress'
                  ? 'No in-progress bot sessions saved.'
                  : sessionTab === 'completed'
                    ? 'No completed bot sessions saved yet.'
                    : 'No saved bot sessions yet. Start a game and click Save to keep your progress or review standings here.'}
              </div>
            ) : (
              displayedSessions.map((s) => {
                const level = s.setup?.level ?? s.game?.level ?? 0;
                const rawVariant = s.setup?.variant || s.game?.variant || 'normal';
                const isT31 = rawVariant === 'torture31';
                const isFreebet = rawVariant === 'freebet';
                const isDuel = rawVariant === 'duel';
                const variantLabel = isT31 ? 'Torture 31' : isFreebet ? 'Torture Freebet' : isDuel ? 'Torture Duel' : 'Torture Blackjack';
                const diffId = s.setup?.difficulty ?? s.game?.difficulty ?? 'medium';
                const diffLabel = BOT_DIFFICULTIES.find((d) => d.id === diffId)?.label || diffId;
                const seats = s.setup?.seats ?? s.game?.seats?.length ?? 6;
                const roundsCount = s.roundHistory?.length ?? 0;
                const heroSeat = s.game?.seats?.find((seat) => seat.isHero);
                const playerNames = (s.game?.seats || []).map((seat) => seat.name).filter(Boolean);
                const isComplete = s.status === 'complete';
                const timestamp = s.completedAt || s.updatedAt;

                return (
                  <div
                    key={s.id}
                    onClick={() => (isComplete ? setViewingSession(s) : handleResumeBotSession(s.id))}
                    className="group relative rounded-lg border border-[#2a2f37] bg-[#1e2227] hover:bg-[#242a30] hover:border-emerald-500/50 p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 pr-10">
                        <div className="text-sm font-bold text-white truncate flex items-center gap-2 mb-1">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border shrink-0 ${
                              isComplete
                                ? 'bg-amber-950 border-amber-500/40 text-amber-300'
                                : 'bg-emerald-950 border-emerald-500/40 text-emerald-300'
                            }`}
                          >
                            {isComplete ? 'Complete' : 'In Progress'}
                          </span>
                          {isT31 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border bg-cyan-950/70 border-cyan-500/40 text-cyan-300 shrink-0">
                              Torture 31
                            </span>
                          )}
                          {isFreebet && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border bg-violet-950/70 border-violet-500/40 text-violet-300 shrink-0">
                              Torture Freebet
                            </span>
                          )}
                          {isDuel && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border bg-amber-950/70 border-amber-500/40 text-amber-300 shrink-0">
                              Torture Duel
                            </span>
                          )}
                          <span className="truncate">
                            {s.sessionName || `${variantLabel} · Level ${level}`}
                          </span>
                        </div>

                        <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                          <span className="text-slate-300 font-semibold">
                            {isT31 ? 'Torture 31 · ' : isFreebet ? 'Torture Freebet · ' : isDuel ? 'Torture Duel · ' : ''}Level {level} · {diffLabel} · {seats === 2 ? 'Heads-up' : `${seats}-max`}
                          </span>
                          <span className="tabular-nums">
                            {roundsCount} round{roundsCount === 1 ? '' : 's'}
                          </span>
                          {heroSeat && (
                            <span className="tabular-nums text-emerald-300 font-semibold">
                              Your Score: {formatScore(heroSeat.score)}
                              {level >= 1 && (heroSeat.fp || 0) > 0 ? ` · ${heroSeat.fp} FP` : ''}
                            </span>
                          )}
                          {timestamp && (
                            <span className="flex items-center gap-1 text-slate-500">
                              <Calendar size={12} /> {new Date(timestamp).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        {playerNames.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 truncate">
                            <Users size={12} className="shrink-0" />
                            <span className="truncate">{playerNames.join(', ')}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pr-8">
                        {!isComplete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleResumeBotSession(s.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors shadow"
                          >
                            Resume
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingSession(s);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#2a2f37] hover:bg-[#363c45] border border-slate-700/60 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Eye size={13} /> Summary
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteBotSession(s.id, e)}
                      title="Delete session"
                      className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-[#2a2f37] transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bot Session Summary Modal */}
      {viewingSession && (
        <BotsSessionModal
          session={viewingSession}
          onClose={() => setViewingSession(null)}
          onResume={(id) => handleResumeBotSession(id)}
          onDelete={(id) => handleDeleteBotSession(id)}
        />
      )}

      {/* Shared confirmation for destructive actions */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1a1d22] border border-[#2a2f37] rounded-2xl p-5 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Trash2 size={16} className="text-rose-400" />
              {pendingConfirm.title}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">{pendingConfirm.message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-3 py-1.5 rounded-lg bg-[#2a2f37] hover:bg-[#363c45] text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingConfirm.onConfirm;
                  setPendingConfirm(null);
                  action?.();
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                {pendingConfirm.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Score Sheets Download Modal */}
      {showSheetsModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            setShowSheetsModal(false);
            setSelectedSheetGame(null);
          }}
        >
          <div
            className="bg-[#1a1d22] border border-[#2a2f37] rounded-2xl p-5 max-w-lg w-full space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2a2f37]">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileSpreadsheet size={16} className="text-emerald-400" />
                  Score Sheets (.xlsx)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedSheetGame
                    ? 'Download individual level sheets or complete all-levels workbooks.'
                    : 'Select a game variant to view its downloadable Excel & Google Sheets score sheets.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSheetsModal(false);
                  setSelectedSheetGame(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2a2f37] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {!selectedSheetGame ? (
              // Tier 1: Select One of the 3 Game Variants
              <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
                <div className="text-xs text-slate-300 font-semibold px-1">
                  Choose Game Variant:
                </div>
                {GAME_SHEETS_CATALOG.map((cat) => (
                  <div
                    key={cat.key}
                    onClick={() => setSelectedSheetGame(cat.key)}
                    className="rounded-xl border border-[#2a2f37] bg-[#121417] hover:border-emerald-500/50 hover:bg-[#15191e] p-4 flex items-center justify-between gap-3 cursor-pointer transition-all group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
                          {cat.name}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-500/30">
                          {cat.tagline}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {cat.desc}
                      </div>
                      <div className="text-[11px] text-emerald-400/80 mt-2 font-medium">
                        {cat.sheets.length} score sheets available (Levels {cat.sheets.filter(s => typeof s.level === 'number').map(s => s.level).join(', ')} + All Levels)
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#22272e] text-slate-300 group-hover:text-emerald-400 group-hover:bg-emerald-950/40 transition-colors shrink-0">
                      <ChevronRight size={18} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // Tier 2: Show Selected Game's Score Sheets
              <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedSheetGame(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline cursor-pointer"
                  >
                    <ArrowLeft size={13} /> Back to Games
                  </button>
                  <span className="text-[11px] font-bold text-slate-300 px-2.5 py-0.5 rounded bg-[#22272e]">
                    {GAME_SHEETS_CATALOG.find((c) => c.key === selectedSheetGame)?.name}
                  </span>
                </div>

                <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-2.5 text-[11px] text-amber-200/90 leading-normal">
                  <span className="font-bold text-amber-400">Google Sheets Tip:</span> When adding checkboxes, select <strong>Row 5 and below only</strong> (e.g. <code className="text-white bg-black/40 px-1 py-0.5 rounded">E5:E404</code>) and click <em>Insert → Checkbox</em>. <strong>DO NOT select Rows 1–4</strong>, or table headers will turn into checkboxes!
                </div>

                <div className="space-y-2.5">
                  {GAME_SHEETS_CATALOG.find((c) => c.key === selectedSheetGame)?.sheets.map((item) => (
                    <div
                      key={String(item.level)}
                      className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                        item.level === 'all'
                          ? 'border-emerald-500/40 bg-emerald-950/20'
                          : 'border-[#2a2f37] bg-[#121417]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white">{item.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {item.desc}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadScoreSheet(selectedSheetGame, item.level)}
                        className="px-3 py-2 rounded-lg bg-[#4a5a4a] hover:bg-[#5a6a5a] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <Download size={13} /> Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Choose Variant Modal */}
      {showVariantModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowVariantModal(false)}
        >
          <div
            className="bg-[#1a1d22] border border-[#2a2f37] rounded-2xl p-5 max-w-lg w-full space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2a2f37]">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Spade size={16} className="text-emerald-400" />
                  Choose Game Variant
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select a variant to configure your Play Bots match.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVariantModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2a2f37] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  id: 'normal',
                  title: 'Torture Blackjack',
                  badge: 'Levels 0–3 · Target 21',
                  badgeClass: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300',
                  desc: 'Classic 2-card hands, natural Blackjack (A + 10-value), S17 Dealer (L0–1), Free-Play Dealer & Double Down (L2–3), and Quad Splits.',
                },
                {
                  id: 'torture31',
                  title: 'Torture 31',
                  badge: 'Levels 0–3 · Target 31',
                  badgeClass: 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300',
                  desc: '3-card hands, Blackjack (A + any two 10-value cards), S27 Dealer (L0–1), 3-hand splits, Double/Triple Down, and Sextuple Splits.',
                },
                {
                  id: 'freebet',
                  title: 'Torture Freebet',
                  badge: 'Levels 2–3 Only · Freebet',
                  badgeClass: 'bg-violet-950/80 border-violet-500/40 text-violet-300',
                  desc: 'All Splits (except 10s) and all Doubles are free (-2 Double win / +1 loss as normal). Push +1 applies to all players if and only if the Dealer gets to 22.',
                },
                {
                  id: 'duel',
                  title: 'Torture Duel',
                  badge: 'Levels 2–3 Only · 2 Players · 10 FP Cap',
                  badgeClass: 'bg-amber-950/80 border-amber-500/40 text-amber-300',
                  desc: 'Strictly 1v1 (CO vs BTN) direct duel with no Dealer No-BJ Win ±2. Win Bounty Tokens from a 5-token pot to cash in for Erase the Past (-3 FP), The Override (redraw opponent), or The Shield (+0 penalty). Includes 4-round armed auto-forfeit & 10 FP Sudden Death.',
                },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setShowVariantModal(false);
                    navigate(`/bots?variant=${encodeURIComponent(v.id)}`);
                  }}
                  className="w-full text-left rounded-xl border border-[#2a2f37] bg-[#121417] hover:bg-[#1e232b] hover:border-emerald-500/50 p-3.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{v.title}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border shrink-0 ${v.badgeClass}`}>
                      {v.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{v.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
