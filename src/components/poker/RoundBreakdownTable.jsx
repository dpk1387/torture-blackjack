import React from 'react';
import { parseParticipantBreakdown } from '@/lib/breakdownHelper';

export default function RoundBreakdownTable({ round, className = '' }) {
  if (!round || !Array.isArray(round.participants) || round.participants.length === 0) {
    return (
      <div className="p-3 text-xs text-slate-400 text-center">
        No participant breakdown data available.
      </div>
    );
  }

  const level = Number(round.level ?? 2);
  const isL3 = level === 3;
  const isL0 = level === 0;

  // Compute breakdown for each participant
  const breakdowns = round.participants.map((p) => {
    return {
      participant: p,
      data: parseParticipantBreakdown(p, round),
    };
  });

  return (
    <div className={`rounded-xl border border-slate-800 bg-[#0e1218] overflow-hidden text-xs shadow-inner ${className}`}>
      {round.curseLabel && isL3 && (
        <div className="px-3 py-1.5 bg-purple-950/40 border-b border-purple-500/20 text-[11px] text-purple-200 flex items-center justify-between">
          <span className="font-semibold">Table Curse: {round.curseLabel}</span>
          <span className="text-purple-300/80 text-[10px]">Level 3 Curse Modifier Active</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[500px]">
          {/* Columns: Player Names */}
          <thead>
            <tr className="bg-[#141922] border-b border-slate-800 text-slate-300">
              <th className="py-2.5 px-3 font-bold uppercase tracking-wider text-[10px] text-slate-400 w-44 min-w-[150px] shrink-0 sticky left-0 bg-[#141922] z-10 border-r border-slate-800">
                Scoring Criteria
              </th>
              {breakdowns.map(({ participant: p }, idx) => (
                <th key={idx} className="py-2.5 px-3 font-bold text-white whitespace-nowrap min-w-[140px]">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">{p.name}</span>
                    {p.isDealer && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">D</span>}
                    {p.isHero && <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">You</span>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/60 text-[11px]">
            {/* Row 1: Fold / Player Status */}
            <tr className="hover:bg-slate-800/20">
              <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800">
                Status / Action
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2 px-3">
                  {data.folded ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/80 border border-rose-500/40 text-rose-300">
                      Fold
                    </span>
                  ) : data.statusHands?.length > 0 ? (
                    <span className="tabular-nums font-semibold text-slate-200">
                      {data.statusHands.map((hand, hIdx) => (
                        <React.Fragment key={hIdx}>
                          {hIdx > 0 && <span className="text-slate-500"> / </span>}
                          {hand.mult > 1 && <span className="text-slate-400">{hand.mult}× </span>}
                          <span className={hand.isBust ? 'text-rose-400 font-bold' : 'text-slate-200 font-semibold'}>
                            {hand.total}
                          </span>
                        </React.Fragment>
                      ))}
                    </span>
                  ) : (
                    <span className="text-slate-200 font-medium">{data.statusText}</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 2: Absolute (=) - One row explaining it */}
            <tr className="hover:bg-slate-800/20 bg-slate-900/30">
              <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800">
                <div>Absolute (=)</div>
                <div className="text-[9px] text-slate-500 font-normal">Score resets &amp; floors</div>
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2 px-3">
                  {data.folded ? (
                    <span className="text-slate-500">—</span>
                  ) : data.absolute.applied ? (
                    <div>
                      <div className="font-bold text-cyan-300">{data.absolute.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{data.absolute.explanation}</div>
                    </div>
                  ) : (
                    <div>
                      <span className="text-slate-400">None</span>
                      <span className="text-[10px] text-slate-500 ml-1">({data.absolute.valueText})</span>
                    </div>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 3: Blackjack - One row explaining it */}
            <tr className="hover:bg-slate-800/20">
              <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800">
                <div>Blackjack</div>
                <div className="text-[9px] text-slate-500 font-normal">Natural 21/31 scoring</div>
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2 px-3">
                  {data.folded ? (
                    <span className="text-slate-500">—</span>
                  ) : data.blackjack.applied ? (
                    <div>
                      <div className="font-bold text-amber-300">{data.blackjack.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{data.blackjack.explanation}</div>
                    </div>
                  ) : (
                    <span className="text-slate-400">None (0)</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 4a: Relative — Wins vs Dealer */}
            <tr className="hover:bg-slate-800/20 bg-slate-900/30">
              <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800 pl-4">
                <div>↳ Rel: Wins</div>
                <div className="text-[9px] text-slate-500 font-normal">Win multipliers vs Dealer</div>
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2 px-3">
                  {data.folded ? (
                    <span className="text-slate-500">—</span>
                  ) : data.relative.wins.text !== '0' && data.relative.wins.text !== '—' ? (
                    <span className="font-bold text-emerald-400">{data.relative.wins.text}</span>
                  ) : (
                    <span className="text-slate-500">0</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 4b: Relative — Losses & Busts */}
            <tr className="hover:bg-slate-800/20">
              <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800 pl-4">
                <div>↳ Rel: Losses &amp; Busts</div>
                <div className="text-[9px] text-slate-500 font-normal">Losses, busts &amp; shields</div>
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2 px-3">
                  {data.folded ? (
                    <span className="text-slate-500">—</span>
                  ) : data.relative.lossesAndBusts.text !== '0' && data.relative.lossesAndBusts.text !== '—' ? (
                    <span className="font-bold text-rose-300">{data.relative.lossesAndBusts.text}</span>
                  ) : (
                    <span className="text-slate-500">0</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 4c: Relative — Pushes */}
            <tr className="hover:bg-slate-800/20 bg-slate-900/30">
              <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800 pl-4">
                <div>↳ Rel: Pushes</div>
                <div className="text-[9px] text-slate-500 font-normal">Ties / Dealer 22 push</div>
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2 px-3">
                  {data.folded ? (
                    <span className="text-slate-500">—</span>
                  ) : data.relative.pushes.text !== '0' && data.relative.pushes.text !== '—' ? (
                    <span className="text-slate-300 font-medium">{data.relative.pushes.text}</span>
                  ) : (
                    <span className="text-slate-500">0</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 4d: Relative — Press (Level 3 Only) */}
            {isL3 && (
              <tr className="hover:bg-slate-800/20">
                <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800 pl-4">
                  <div>↳ Rel: Press (2×)</div>
                  <div className="text-[9px] text-slate-500 font-normal">Card 1 declared press</div>
                </td>
                {breakdowns.map(({ data }, idx) => (
                  <td key={idx} className="py-2 px-3">
                    {data.folded ? (
                      <span className="text-slate-500">—</span>
                    ) : data.relative.press.applied ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-fuchsia-950/80 border border-fuchsia-500/40 text-fuchsia-300">
                        Press 2×
                      </span>
                    ) : (
                      <span className="text-slate-400">No Press</span>
                    )}
                  </td>
                ))}
              </tr>
            )}

            {/* Row 4e: Relative — Overbooking (Level 3 Only) */}
            {isL3 && (
              <tr className="hover:bg-slate-800/20 bg-slate-900/30">
                <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800 pl-4">
                  <div>↳ Rel: Overbooking</div>
                  <div className="text-[9px] text-slate-500 font-normal">+1 split fee</div>
                </td>
                {breakdowns.map(({ data }, idx) => (
                  <td key={idx} className="py-2 px-3">
                    {data.folded ? (
                      <span className="text-slate-500">—</span>
                    ) : data.relative.overbook.applied ? (
                      <span className="font-bold text-amber-300">Overbook (+1)</span>
                    ) : (
                      <span className="text-slate-500">None (0)</span>
                    )}
                  </td>
                ))}
              </tr>
            )}

            {/* Row 4f: Total Relative */}
            <tr className="hover:bg-slate-800/20 bg-slate-800/40 font-semibold">
              <td className="py-2 px-3 font-bold text-slate-200 sticky left-0 bg-[#121620] z-10 border-r border-slate-800">
                Total Relative (±)
              </td>
              {breakdowns.map(({ data }, idx) => {
                const isPos = data.relative.totalRelative.text.startsWith('+');
                const isNeg = data.relative.totalRelative.text.startsWith('-');
                return (
                  <td key={idx} className="py-2 px-3">
                    <span className={`tabular-nums font-bold ${isNeg ? 'text-emerald-400' : isPos ? 'text-rose-300' : 'text-slate-300'}`}>
                      {data.relative.totalRelative.text}
                    </span>
                  </td>
                );
              })}
            </tr>

            {/* Row 5: Curses (Level 3 Only) - One row explaining it */}
            {isL3 && (
              <tr className="hover:bg-slate-800/20">
                <td className="py-2 px-3 font-semibold text-slate-300 sticky left-0 bg-[#0e1218] z-10 border-r border-slate-800">
                  <div>Table Curse</div>
                  <div className="text-[9px] text-slate-500 font-normal">Pre-deal rule modifier</div>
                </td>
                {breakdowns.map(({ data }, idx) => (
                  <td key={idx} className="py-2 px-3">
                    {data.folded ? (
                      <span className="text-slate-500">—</span>
                    ) : data.curses.applied ? (
                      <span className={`font-bold ${data.curses.value < 0 ? 'text-emerald-400' : 'text-purple-300'}`}>
                        {data.curses.label}
                      </span>
                    ) : (
                      <span className="text-slate-500">0</span>
                    )}
                  </td>
                ))}
              </tr>
            )}

            {/* Row 6: Net Change (Δ) */}
            <tr className="hover:bg-slate-800/20 bg-slate-800/50 border-t border-slate-700/60 font-bold">
              <td className="py-2.5 px-3 text-white sticky left-0 bg-[#141924] z-10 border-r border-slate-800">
                Net Round Change (Δ)
              </td>
              {breakdowns.map(({ data }, idx) => {
                const net = data.netChange;
                const netColor = data.folded
                  ? 'text-slate-400'
                  : data.isHfsReset
                    ? 'text-rose-300'
                    : net < 0
                      ? 'text-emerald-400'
                      : net > 0
                        ? 'text-rose-300'
                        : 'text-slate-300';
                return (
                  <td key={idx} className="py-2.5 px-3">
                    <span className={`text-sm tabular-nums font-extrabold ${netColor}`}>
                      {data.netChangeText}
                    </span>
                  </td>
                );
              })}
            </tr>

            {/* Row 7: New Score */}
            <tr className="hover:bg-slate-800/20 bg-[#161d27] font-bold">
              <td className="py-2.5 px-3 text-amber-300 sticky left-0 bg-[#161d27] z-10 border-r border-slate-800">
                New Score
              </td>
              {breakdowns.map(({ data }, idx) => (
                <td key={idx} className="py-2.5 px-3">
                  <div className="tabular-nums font-black text-amber-300 text-sm">
                    {data.scoreAfter}
                  </div>
                  <div className="text-[9px] text-slate-500 font-normal">
                    {data.isHfsReset && data.scoreBeforeHfs !== null
                      ? `(was ${data.scoreBefore} · hit ${data.scoreBeforeHfs > 0 ? `+${data.scoreBeforeHfs}` : data.scoreBeforeHfs})`
                      : `(was ${data.scoreBefore})`}
                  </div>
                  {data.forfeitTriggered && (
                    <div className="text-[10px] text-rose-300 font-bold mt-0.5 leading-tight">
                      Triggered {data.forfeitTriggered.label}! (+{data.forfeitTriggered.fpAwarded} FP)
                    </div>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
