import React, { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import * as E from '../engine/engine.js';
import type { SMBDData } from '../types';
import { ArchivalTag, FolioHeader, FolioRule, ReaderGuide } from '../components/ui';

const MILESTONES: Array<[number, string, string]> = [
  [19721216, '1972-12-16', 'Commencement (Original Constitution)'],
  [19730715, '1973-07-15', '1st Amendment (Art. 47A)'],
  [19730922, '1973-09-22', '2nd Amendment (Part IXA Emergency)'],
  [19741128, '1974-11-28', '3rd Amendment (Land Boundary)'],
  [19750125, '1975-01-25', '4th Amendment (Presidential / One-Party)'],
  [19790406, '1979-04-06', '5th Amendment (SJC, Referendum, Art. 92A)'],
  [19880609, '1988-06-09', '8th Amendment (Bangla, Dhaka, Art. 2A)'],
  [19900623, '1990-06-23', '10th Amendment (Women Seats Extended)'],
  [19910918, '1991-09-18', '12th Amendment (Parliamentary Restored; 92A Omitted)'],
  [19960328, '1996-03-28', '13th Amendment (Chapter IIA Caretaker Govt)'],
  [20040517, '2004-05-17', '14th Amendment (45 Women Seats, Judge Age 67)'],
  [20110703, '2011-07-03', '15th Amendment (Caretaker & Referendum Omitted; 7A/7B)'],
  [20110704, '2011-07-04', 'Official bdlaws Portal & PDF Print Typos Enter Print'],
  [20140922, '2014-09-22', '16th Amendment (Parliamentary Judicial Removal)'],
  [20180729, '2018-07-29', '17th Amendment (25-Year Women Seats to 2044)'],
  [20241020, '2024-10-20', 'Appellate Division Voided 16th Amend (Art. 96 SJC Revived)'],
  [20241217, '2024-12-17', 'HCD 15th Amend Verdict (Arts. 7A, 7B, 44(2) Voided; 142(1A) Revived)'],
  [20250902, '2025-09-02', 'HCD Struck Down Amended Art. 116 (1972 SC Control Restored)'],
  [20251120, '2025-11-20', 'Appellate Division Unanimously Revived Chapter IIA Caretaker (58A–58E)'],
  [20260609, '2026-06-09', 'Appellate Division Stayed HCD Art. 116 Verdict Pending Appeal'],
  [20260709, '2026-07-09', 'Appellate Division Dismissed 15th Amend Appeals (10 Overrides Final)'],
  [20261216, '2026-12-16', '54th Anniversary Audit (10 Settled Overrides + 13 Typos + Art. 116 Stayed)'],
];

function highlightDiffWords(
  primary: string | null,
  other: string | null,
  tone: 'green' | 'red'
): React.ReactNode {
  if (primary === null) {
    return (
      <span className="italic font-mono text-xs text-[#726D62]">
        [Absent / omitted on this track on selected date]
      </span>
    );
  }
  if (other === null || primary === other) return primary;

  const a = primary.split(/(\s+)/);
  const b = other.split(/(\s+)/);
  const bSet = new Set(other.split(/\s+/));
  const markCls =
    tone === 'green'
      ? 'bg-[#E6F3EE] text-[#00573F] px-0.5 border-b border-[#006A4E]'
      : 'bg-[#FBEAEA] text-[#991B1B] px-0.5 border-b border-[#B91C1C]';

  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (
    suf < a.length - pre &&
    suf < b.length - pre &&
    a[a.length - 1 - suf] === b[b.length - 1 - suf]
  ) {
    suf++;
  }

  return a.map((tok, i) => {
    const insideSpan = i >= pre && i < a.length - suf;
    const uniqueWord = tok.trim().length > 0 && !bSet.has(tok.trim());
    if (insideSpan && (a.length - pre - suf < 25 || uniqueWord)) {
      return (
        <mark key={i} className={markCls}>
          {tok}
        </mark>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

type DriftFilter = 'all' | 'judicial' | 'typo' | 'anyDrift';

export default function DualTrackClothPage({
  data,
  onOpenLean,
}: {
  data: SMBDData;
  onOpenLean?: (filePath: string) => void;
}) {
  const [milestoneIdx, setMilestoneIdx] = useState(MILESTONES.length - 1);
  const [track, setTrack] = useState<'courtInForce' | 'gazette'>('courtInForce');
  const [driftFilter, setDriftFilter] = useState<DriftFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('96');

  const [day, dateIso, milestoneDesc] = MILESTONES[milestoneIdx];

  const evaluated = useMemo(() => {
    return data.history.provisions.map((p) => {
      const g = E.replayProvision(p, 'gazette', day);
      const c = E.replayProvision(p, 'courtInForce', day);
      const cur = track === 'gazette' ? g : c;
      const drifts = g !== c;
      const activeRevs = p.revisions.filter((r) => r.day <= day);
      const hasCourt = activeRevs.some((r) => r.auth.kind === 'supremeCourt');
      const isJudicialDrift = drifts && hasCourt;
      const isTypoDrift = drifts && !hasCourt;
      const isStayedSubJudice = !drifts && hasCourt;
      let status: 'absent' | 'judicialDrift' | 'typoDrift' | 'stayed' | 'amend' | 'orig' = 'orig';
      if (cur === null && !drifts) status = 'absent';
      else if (isJudicialDrift) status = 'judicialDrift';
      else if (isTypoDrift) status = 'typoDrift';
      else if (isStayedSubJudice) status = 'stayed';
      else if (activeRevs.length > 0) status = 'amend';
      return { p, g, c, drifts, isJudicialDrift, isTypoDrift, isStayedSubJudice, status };
    });
  }, [data, day, track]);

  const judicialCountNow = useMemo(
    () => evaluated.filter((x) => x.isJudicialDrift).length,
    [evaluated]
  );
  const typoCountNow = useMemo(() => evaluated.filter((x) => x.isTypoDrift).length, [evaluated]);
  const stayedCountNow = useMemo(
    () => evaluated.filter((x) => x.isStayedSubJudice).length,
    [evaluated]
  );
  const totalDriftNow = judicialCountNow + typoCountNow;

  const tiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluated.filter(({ p, drifts, isJudicialDrift, isTypoDrift }) => {
      if (driftFilter === 'judicial' && !isJudicialDrift) return false;
      if (driftFilter === 'typo' && !isTypoDrift) return false;
      if (driftFilter === 'anyDrift' && !drifts) return false;
      if (!q) return true;
      return p.id.toLowerCase().includes(q) || p.title.toLowerCase().includes(q);
    });
  }, [evaluated, driftFilter, search]);

  const selected = useMemo(() => {
    return evaluated.find((x) => x.p.id === selectedId) || evaluated[0];
  }, [evaluated, selectedId]);

  const tileCls: Record<string, string> = {
    orig: 'bg-[#FFFEFA] text-[#141413] border-[#D8D1C4] hover:border-[#141413]',
    amend: 'bg-[#EFEAE0] text-[#141413] border-[#B6AC9B] hover:border-[#141413]',
    stayed: 'bg-[#E6F3EE] text-[#00573F] border-[#006A4E] hover:border-[#141413]',
    judicialDrift: 'bg-[#FBEAEA] text-[#991B1B] border-[#B91C1C]/80 hover:border-[#B91C1C]',
    typoDrift: 'bg-[#FBF3E4] text-[#7A440B] border-[#8C4F0E]/75 hover:border-[#8C4F0E]',
    absent: 'bg-[#F7F4EC] text-[#A29B8E] border-dashed border-[#D8D1C4] hover:border-[#726D62]',
  };

  return (
    <div className="space-y-8">
      <FolioHeader
        folioNumber="03"
        sectionLabel={`Const/*.lean · 173 Provisions · ${data.meta.revisions} Dated Revisions`}
        title="Dual-Track Constitutional Cloth (1972 → 2026)"
        summary="Scrub across 54 years of constitutional history. Every provision replays simultaneously on official Ministry of Law portal text (gazette) and living Supreme Court jurisprudence (courtInForce), strictly separating substantive judicial overrides (crimson) from pure print/typographical drifts (ochre)."
        meta={
          <>
            <ArchivalTag tone="ink">{dateIso}</ArchivalTag>
            <ArchivalTag tone={judicialCountNow > 0 ? 'red' : 'green'}>
              {judicialCountNow} judicial overrides
            </ArchivalTag>
            <ArchivalTag tone={typoCountNow > 0 ? 'ochre' : 'green'}>
              {typoCountNow} print typos
            </ArchivalTag>
            {stayedCountNow > 0 && (
              <ArchivalTag tone="green">{stayedCountNow} stayed (Art. 116)</ArchivalTag>
            )}
          </>
        }
      />

      <ReaderGuide
        title="Separating 10 settled Supreme Court overrides, 13 print typos, and 1 stayed appeal (Art. 116)"
        leanFile="StateMachineBD/Const.lean"
        onOpenLean={onOpenLean}
      >
        Lean 4&apos;s kernel theorem <code>drift_partition_exact</code> partitions all 23 live
        divergences without conflation: <strong>10 crimson tiles</strong> (
        <code>7A, 7B, 44(2), 58A–58E, 96, 142</code>) are settled judicial overrides where Supreme
        Court verdicts supersede <code>bdlaws.minlaw.gov.bd</code> (upheld by AD 9 Jul 2026),
        whereas <strong>13 ochre tiles</strong> (
        <code>PRE, 6, 19, 50, 59, 66, 67, 74, 78, 99, 102, 141A, 153</code>) diverge solely due to
        verbatim portal/PDF printing typos. <strong>Sub judice (emerald tile):</strong>{' '}
        <code>Art. 116</code> was struck down by the HCD on 2 Sep 2025 (scrub to 2025-09-02 to see
        it turn crimson!) and stayed by the Appellate Division on 9 Jun 2026 pending final appeal,
        so it is excluded from settled overrides (<code>art116_stayed_pending_appeal</code>).{' '}
        <strong>Reconciled corpus:</strong> <code>153 base + 14 lettered = 167 Act 367 articles</code>{' '}
        + <code>1 Preamble</code> + <code>5 revived Ch. IIA</code> = <strong>173</strong>{' '}
        (<code>167</code> active on <code>gazette</code>, <code>170</code> active on{' '}
        <code>courtInForce</code>, <code>172</code> active on ≥1 track; only <code>Art. 92A</code>{' '}
        omitted on both).
      </ReaderGuide>

      {/* Timeline & Tapestry Plate */}
      <div className="border border-[#141413] bg-[#FFFEFA] p-5 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-[#D8D1C4]">
          <div>
            <div className="font-mono text-xs text-[#006A4E] font-semibold">{dateIso}</div>
            <div className="font-editorial text-xl font-semibold text-[#141413] mt-0.5">
              {milestoneDesc}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as 'courtInForce' | 'gazette')}
              className="border border-[#141413] bg-[#FFFEFA] px-3 py-1.5 text-xs font-mono text-[#141413] rounded-[2px]"
            >
              <option value="courtInForce">View: Living Supreme Court Law</option>
              <option value="gazette">View: Official bdlaws Portal</option>
            </select>

            <div className="inline-flex border border-[#141413] bg-[#FFFEFA] rounded-[2px] overflow-hidden">
              {(
                [
                  { id: 'all', lbl: 'All 173' },
                  { id: 'judicial', lbl: `${judicialCountNow} Judicial` },
                  { id: 'typo', lbl: `${typoCountNow} Typos` },
                  { id: 'anyDrift', lbl: `All ${totalDriftNow} Drifts` },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setDriftFilter(btn.id)}
                  className={`px-2.5 py-1.5 text-xs font-mono cursor-pointer transition-colors ${
                    driftFilter === btn.id
                      ? btn.id === 'judicial'
                        ? 'bg-[#B91C1C] text-[#FFFEFA] font-semibold'
                        : btn.id === 'typo'
                          ? 'bg-[#8C4F0E] text-[#FFFEFA] font-semibold'
                          : 'bg-[#141413] text-[#FFFEFA] font-semibold'
                      : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
                  }`}
                >
                  {btn.lbl}
                </button>
              ))}
            </div>

            <div className="relative">
              <Icon
                icon="ph:magnifying-glass"
                className="w-3.5 h-3.5 text-[#726D62] absolute left-2.5 top-1/2 -translate-y-1/2"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Art. # or title…"
                className="border border-[#D8D1C4] focus:border-[#141413] bg-[#F7F4EC] pl-8 pr-3 py-1.5 text-xs font-mono text-[#141413] w-40 rounded-[2px] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* History Slider */}
        <div>
          <input
            type="range"
            min={0}
            max={MILESTONES.length - 1}
            value={milestoneIdx}
            onChange={(e) => setMilestoneIdx(Number(e.target.value))}
            className="w-full cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[10.5px] text-[#726D62] mt-1">
            <span>1972</span>
            <span>1979 (5th)</span>
            <span>1991 (12th)</span>
            <span>1996 (Caretaker)</span>
            <span>2011 (15th)</span>
            <span>2024–2025 SC Revivals</span>
            <span>2026 Audit</span>
          </div>
        </div>

        {/* Swatch Key (distinct crimson Judicial Override vs ochre Print Typo) */}
        <div className="flex flex-wrap gap-4 text-[11px] font-mono text-[#4E4B44]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[#FFFEFA] border border-[#D8D1C4]" /> 1972 Original
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[#EFEAE0] border border-[#B6AC9B]" /> Amended by Parliament
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[#FBEAEA] border border-[#B91C1C]" /> Judicial Override Drift ({judicialCountNow})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[#FBF3E4] border border-[#8C4F0E]" /> Portal Print Typo Only ({typoCountNow})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[#E6F3EE] border border-[#006A4E]" /> Sub Judice / Stayed ({stayedCountNow})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[#F7F4EC] border border-dashed border-[#A29B8E]" /> Absent / Omitted
          </span>
        </div>

        {/* 173-Tile Tapestry */}
        <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-14 lg:grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-1.5">
          {tiles.map(({ p, status }) => {
            const isSel = p.id === selectedId;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                title={`${p.id === 'Preamble' ? 'Preamble' : 'Art. ' + p.id}: ${p.title}`}
                className={`border py-1.5 px-1 text-[11px] font-mono font-semibold text-center rounded-[2px] transition-colors cursor-pointer ${
                  tileCls[status]
                } ${isSel ? 'outline outline-2 outline-offset-1 outline-[#141413]' : ''}`}
              >
                {p.id === 'Preamble' ? 'PRE' : p.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* Verbatim Side-by-Side Diff Folio */}
      <FolioRule
        title={`${
          selected.p.id === 'Preamble' ? 'Supra-Preamble & Preamble' : `Article ${selected.p.id}`
        } — ${selected.p.title}`}
        right={
          <>
            <ArchivalTag
              tone={
                selected.isJudicialDrift ? 'red' : selected.isTypoDrift ? 'ochre' : 'green'
              }
            >
              {selected.isJudicialDrift
                ? `Substantive Judicial Override (${dateIso})`
                : selected.isTypoDrift
                  ? `Print / Typo Drift Only (${dateIso})`
                  : selected.isStayedSubJudice
                    ? `Sub Judice · Stayed Pending Appeal (${dateIso})`
                    : `Byte-identical on ${dateIso}`}
            </ArchivalTag>
            <ArchivalTag tone="muted">{selected.p.revisions.length} revisions</ArchivalTag>
          </>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#141413] bg-[#FFFEFA] divide-y lg:divide-y-0 lg:divide-x divide-[#D8D1C4]">
          <div className="p-5">
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#D8D1C4]">
              <span className="font-mono text-xs font-semibold text-[#00573F]">
                Track A · Living Supreme Court Law (courtInForce)
              </span>
              {selected.drifts && (
                <span className="font-mono text-[10.5px] text-[#006A4E]">green = living text</span>
              )}
            </div>
            <div className="font-editorial text-[16px] leading-[1.7] text-[#141413] max-h-80 overflow-y-auto whitespace-pre-wrap">
              {highlightDiffWords(selected.c, selected.g, 'green')}
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#D8D1C4]">
              <span className="font-mono text-xs font-semibold text-[#991B1B]">
                Track B · Official bdlaws.minlaw.gov.bd Portal (gazette)
              </span>
              {selected.drifts && (
                <span className="font-mono text-[10.5px] text-[#B91C1C]">
                  red = {selected.isJudicialDrift ? 'superseded text' : 'portal print typo'}
                </span>
              )}
            </div>
            <div className="font-editorial text-[16px] leading-[1.7] text-[#141413] max-h-80 overflow-y-auto whitespace-pre-wrap">
              {highlightDiffWords(selected.g, selected.c, 'red')}
            </div>
          </div>
        </div>

        <div className="mt-4 border border-[#D8D1C4] bg-[#FFFEFA]">
          <div className="px-4 py-2 bg-[#EFEAE0]/70 border-b border-[#D8D1C4] font-mono text-[11px] font-semibold text-[#4E4B44]">
            Signed revision ledger ({selected.p.part})
          </div>
          <div className="divide-y divide-[#D8D1C4] font-mono text-xs max-h-44 overflow-y-auto">
            {selected.p.revisions.length === 0 ? (
              <div className="px-4 py-3 text-[#726D62]">
                Unamended since 16 December 1972 (19721216) — byte-identical on both tracks.
              </div>
            ) : (
              selected.p.revisions.map((r, i) => {
                const who =
                  r.auth.kind === 'amendment'
                    ? `Amendment ${r.auth.num} (${r.auth.sec})`
                    : r.auth.kind === 'supremeCourt'
                      ? `Supreme Court: ${r.auth.case}`
                      : `Portal Drift: ${r.auth.note}`;
                return (
                  <div key={i} className="px-4 py-2 flex flex-wrap items-center gap-2.5">
                    <span className="text-[#726D62]">{i + 1}.</span>
                    <span className="font-semibold text-[#141413]">{r.day}</span>
                    <ArchivalTag
                      tone={
                        r.scope === 'courtOnly'
                          ? 'green'
                          : r.scope === 'gazetteOnly'
                            ? 'ochre'
                            : 'muted'
                      }
                    >
                      {r.scope}
                    </ArchivalTag>
                    <span className="text-[#141413]">{who}</span>
                    <span className="text-[#726D62]">→ {r.op.op}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </FolioRule>
    </div>
  );
}
