import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Play, TableProperties, Trash2, Trophy, Users, X } from 'lucide-react';
import { BOT_DIFFICULTIES } from '@/lib/bots';
import { computeFinalStandings, formatEndConditionLabel } from '@/lib/tortureBlackjack';
import RoundBreakdownTable from '@/components/poker/RoundBreakdownTable';
import { formatParticipantNetSummary } from '@/lib/breakdownHelper';

function formatScore(val) {
  const n = Number(val) || 0;
  return n > 0 ? `+${n}` : String(n);
}

export default function BotsSessionModal({ session, onClose, onResume, onDelete }) {
  if (!session) return null;

  const level = session.setup?.level ?? session.game?.level ?? 0;
  const rawVariant = session.setup?.variant || session.game?.variant || 'normal';
  const isT31 = rawVariant === 'torture31';
  const isFreebet = rawVariant === 'freebet';
  const isDuel = rawVariant === 'duel';
  const variantLabel = isT31 ? 'Torture 31' : isFreebet ? 'Torture Freebet' : isDuel ? 'Torture Duel' : 'Torture Blackjack';
  const difficultyId = session.setup?.difficulty ?? session.game?.difficulty ?? 'medium';
  const diffLabel = BOT_DIFFICULTIES.find((d) => d.id === difficultyId)?.label || difficultyId;
  const seatCount = session.setup?.seats ?? session.game?.seats?.length ?? 6;
  const seatsLabel = seatCount === 2 ? 'Heads-up' : `${seatCount}-max`;
  const roundHistory = Array.isArray(session.roundHistory) ? session.roundHistory : [];
  const forfeits = session.setup?.forfeits || session.game?.forfeits || [];
  const endCondition = session.game?.endCondition || session.setup?.endCondition;
  const standings = session.standings?.length
    ? session.standings
    : computeFinalStandings(session.game?.seats || [], level);
  const isComplete = session.status === 'complete';
  const savedDate = session.completedAt || session.updatedAt;
  const [openBreakdownRound, setOpenBreakdownRound] = useState(null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#12161f] border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 bg-[#181d27] border-b border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                  isComplete
                    ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                    : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                }`}
              >
                {isComplete ? 'Completed' : 'In Progress'}
              </span>
              {isT31 && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase border bg-cyan-950/60 border-cyan-500/40 text-cyan-300">
                  Torture 31
                </span>
              )}
              {isFreebet && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase border bg-violet-950/60 border-violet-500/40 text-violet-300">
                  Torture Freebet
                </span>
              )}
              {isDuel && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase border bg-amber-950/60 border-amber-500/40 text-amber-300">
                  Torture Duel
                </span>
              )}
              <h2 className="text-base font-bold text-white truncate">
                {session.sessionName || `${variantLabel} · Level ${level}`}
              </h2>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap mt-1">
              <span>Level {level}</span>
              <span>{diffLabel}</span>
              <span>{seatsLabel}</span>
              {endCondition && <span>{formatEndConditionLabel(endCondition, seatCount)}</span>}
              <span>{roundHistory.length} round{roundHistory.length === 1 ? '' : 's'} completed</span>
              {savedDate && (
                <span className="flex items-center gap-1 text-slate-500">
                  <Calendar size={12} /> {new Date(savedDate).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-800/80 bg-[#0e1219] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {!isComplete && onResume && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onResume(session.id);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow"
              >
                <Play size={13} /> Resume Game
              </button>
            )}
          </div>
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(session.id);
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/40 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Trash2 size={13} /> Delete Session
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Standings */}
          <div className="rounded-xl border border-slate-800 bg-[#1a1d22] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 flex items-center gap-1.5">
                <Trophy size={12} className="text-amber-400" />
                {isComplete ? 'Final Standings' : 'Current Standings'}
              </div>
              <span className="text-[11px] text-slate-500">
                {level === 1
                  ? 'Ranked by FP + Score sum (lower FP tiebreaker)'
                  : level >= 2
                    ? 'Ranked by FP (lowest first), then Score'
                    : 'Lower score wins'}
              </span>
            </div>

            {standings.length === 0 ? (
              <p className="text-xs text-slate-500">No player standings recorded.</p>
            ) : (
              <div className="bg-[#121417] border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-left">
                      <th className="py-2 px-3">Rank</th>
                      <th className="py-2 px-3">Player</th>
                      {level >= 1 && <th className="py-2 px-3 text-right">FP</th>}
                      <th className="py-2 px-3 text-right">Score</th>
                      {level === 1 && <th className="py-2 px-3 text-right">Final</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((s, idx) => (
                      <tr key={s.seat ?? idx} className="border-b border-slate-800/60 last:border-b-0">
                        <td className="py-2 px-3 tabular-nums text-slate-400 font-bold">#{idx + 1}</td>
                        <td className="py-2 px-3 font-semibold text-white">
                          {s.name}
                          {s.isHero && <span className="ml-1.5 text-[10px] text-emerald-400">(You)</span>}
                        </td>
                        {level >= 1 && (
                          <td className="py-2 px-3 text-right tabular-nums text-amber-300 font-bold">{s.fp || 0}</td>
                        )}
                        <td className="py-2 px-3 text-right tabular-nums text-slate-200">{formatScore(s.score)}</td>
                        {level === 1 && (
                          <td className="py-2 px-3 text-right tabular-nums font-bold text-emerald-300">
                            {formatScore(s.finalScore ?? ((s.score || 0) + (s.fp || 0)))}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Forfeits (Levels 1–3) */}
          {level >= 1 && forfeits.length > 0 && (() => {
            const forfeitScoringMode = session.game?.forfeitScoringMode || session.setup?.forfeitScoringMode || 'linear';
            const isThresholdEqual = level === 3 && forfeitScoringMode === 'threshold_equal';
            return (
              <div className="rounded-xl border border-slate-800 bg-[#1a1d22] p-4">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">
                  Configured Forfeits{isThresholdEqual ? ' · Threshold-Equal FP' : ''}
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {forfeits.map((f, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-[#121417] border border-slate-800 px-3 py-2">
                      <span className="text-slate-200 truncate">{f.label}</span>
                      <span className="tabular-nums text-rose-300 font-bold ml-2 shrink-0">
                        Score {f.threshold} ({isThresholdEqual ? f.threshold : i + 1} FP)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Round History */}
          <div>
            <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2 flex items-center gap-1.5">
              <Users size={12} /> Round Breakdown ({roundHistory.length})
            </div>
            {roundHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No rounds completed in this session yet.</p>
            ) : (
              <div className="space-y-2.5">
                {roundHistory.map((rh) => {
                  const isOpen = openBreakdownRound === rh.roundNumber;
                  const roundWithLevel = { ...rh, level: rh.level ?? level, variant: rh.variant ?? rawVariant };
                  return (
                    <div key={rh.roundNumber} className="rounded-xl bg-[#1a1d22] border border-slate-800 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">
                            Round {rh.roundNumber} · Dealer: {rh.dealerName}
                          </span>
                          {rh.curseLabel && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-500/30 text-purple-300 font-semibold">
                              Curse: {rh.curseLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-emerald-300 tabular-nums font-semibold">
                            Your Score: {formatScore(rh.heroScore)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setOpenBreakdownRound(isOpen ? null : rh.roundNumber)}
                            className="px-2.5 py-1 rounded-lg bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                            title="Toggle scoring criteria breakdown table"
                          >
                            <TableProperties size={12} />
                            {isOpen ? 'Hide Breakdown' : 'Breakdown'}
                          </button>
                        </div>
                      </div>

                      {rh.forfeits?.length > 0 && (
                        <div className="text-[11px] text-rose-300 font-semibold">
                          Forfeits: {rh.forfeits.join(' · ')}
                        </div>
                      )}

                      {/* Front view: only change in score and new score */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                        {(rh.participants || []).map((p, idx) => {
                          const { text: changeText, colorClass: changeColor } = formatParticipantNetSummary(p, roundWithLevel);
                          return (
                            <div key={idx} className="rounded bg-[#121417] px-2.5 py-1.5 flex items-center justify-between gap-2 border border-slate-800/60">
                              <span className="truncate text-slate-300 font-medium">
                                {p.name}
                                {p.isDealer && <span className="ml-1 text-[9px] text-amber-300 font-bold">(D)</span>}
                                {p.isHero && <span className="ml-1 text-[9px] text-emerald-400 font-semibold">(You)</span>}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                                <span className={`font-bold ${changeColor}`}>{changeText}</span>
                                <span className="text-slate-500 text-[10px]">→</span>
                                <span className="font-bold text-amber-300">Score {formatScore(p.scoreAfter)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Breakdown Table */}
                      {isOpen && (
                        <div className="pt-2 border-t border-slate-800">
                          <RoundBreakdownTable round={roundWithLevel} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#181d27] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
