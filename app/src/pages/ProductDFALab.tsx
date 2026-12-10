import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  MarkerType,
  type Edge,
  type Node,
} from '@xyflow/react';
import { motion } from 'framer-motion';
import { Icon } from '@iconify/react';
import * as E from '../engine/engine.js';
import type { SMBDData, SolvedProductDFA } from '../types';
import { ArchivalTag, FolioHeader, ReaderGuide } from '../components/ui';
import { dfaEdgeTypes, dfaNodeTypes } from '../components/dfa/DfaGraphNodes';

const SHORT_EVENT: Record<string, string> = {
  proposeAmendPartI: '1. proposePartI',
  passTwoThirds142: '2. pass2/3(142)',
  allegeArt7AOffence: '1. allege7A',
  demandSentencePreTrial: '2. sentencePreTrial',
  proclaimEmergInternal: '1. proclaimEmerg',
  pmAdviceSuspendWrits141C: '2. pmAdvice141C',
  suspendArt32LifeWrit: '3. suspendArt32',
  grantOfficialReligiousStatus: '1. stateStatus',
  majorityMPsOpposePM: '1. mpsOpposePM',
  voteNoConfidence: '2. voteNoConf',
  enactImmunizedLaw47: '1. enactLaw47',
  fileHCDWrit102: '2. fileWrit102',
};

/** Complete structural transition topology for all 6 DFAs so NO state box EVER floats disconnected! */
const CANONICAL_TOPOLOGY: Record<
  string,
  {
    A: Array<[string, string, string]>;
    B: Array<[string, string, string]>;
    waitLoopsB?: Array<[string, string]>;
    plainMeaning: string;
    realWorldStory: string;
  }
> = {
  'DFA-01': {
    A: [
      ['idle', 'partITargeted', 'proposeAmendPartI'],
      ['partITargeted', 'barredBy7B', 'passTwoThirds142'],
    ],
    B: [
      ['idle', 'billProposed', 'proposeAmendPartI'],
      ['billProposed', 'passed2_3', 'passTwoThirds142'],
    ],
    plainMeaning:
      'Both Article 7B ("Notwithstanding anything in article 142...") and Article 142 ("Notwithstanding anything in this Constitution...") claim supreme override power over each other.',
    realWorldStory:
      'On the official bdlaws portal, Parliament passing a 2/3 bill on Part I triggers a legal deadlock where one article says FORBIDDEN and the other says PERMITTED — both claiming override priority. After the 17 Dec 2024 High Court judgment voided Art. 7B, M_A stays safely locked at idle (L = ∅).',
  },
  'DFA-02': {
    A: [
      ['idle', 'alleged', 'allegeArt7AOffence'],
      ['alleged', 'sentenceDemanded', 'demandSentencePreTrial'],
    ],
    B: [
      ['idle', 'accused', 'allegeArt7AOffence'],
      ['accused', 'trialRequired', 'demandSentencePreTrial'],
    ],
    plainMeaning:
      'Official English PDF (Act 367, p. 4) literally commands that any person "alleged" to have committed an Art. 7A offence "shall be sentenced" with the highest punishment — colliding directly with Arts. 32 & 35(3).',
    realWorldStory:
      'Crucial Art. 153(3) bilingual cross-check: extracting official Bengali Act 957 (bdlaws.minlaw.gov.bd/act-details-957.html) proves the authoritative Bangla text says "দোষী ব্যক্তি" (guilty/convicted person), NOT "অভিযুক্ত" (alleged). Under Art. 153(3), Bengali prevails over this English drafting error — and independently, the Dec 17, 2024 HCD verdict struck down Art. 7A on courtInForce, proving L(M) = ∅.',
  },
  'DFA-03': {
    A: [
      ['idle', 'emergOn', 'proclaimEmergInternal'],
      ['emergOn', 'adviceGiven', 'pmAdviceSuspendWrits141C'],
      ['adviceGiven', 'lifeSuspended', 'suspendArt32LifeWrit'],
    ],
    B: [
      ['idle', 'emergOn', 'proclaimEmergInternal'],
      ['emergOn', 'lifeProtected', 'suspendArt32LifeWrit'],
    ],
    waitLoopsB: [['emergOn', 'pmAdviceSuspendWrits141C']],
    plainMeaning:
      'Unlike India’s 44th Amendment (1978, exempting Right to Life & Anti-Torture), Bangladesh’s Art. 141C still lets an emergency order suspend court enforcement of EVERY Part III right — including Art. 32 (Life) and Art. 35(5) (Anti-Torture).',
    realWorldStory:
      'Notice how this collision stays ACTIVE on both the official portal AND living Supreme Court law today! Switching to JulyCharter2026 activates Clause 8 ("except articles 32 and 35"), turning edge 3 into a blocked safeguard and proving L(M) = ∅ across all infinite traces.',
  },
  'DFA-04': {
    A: [['idle', 'stateReligionMandated', 'grantOfficialReligiousStatus']],
    B: [['idle', 'religiousStatusBarred', 'grantOfficialReligiousStatus']],
    plainMeaning:
      'Tier II Structural Tension (not a drafting bug): Article 2A establishes Islam as State Religion while Article 12(b) commits the State to eliminating state political status for any religion.',
    realWorldStory:
      'Legal distinction: because Article 8(2) explicitly makes Part II (including Art. 12) non-justiciable, Bangladesh’s Supreme Court treats this via harmonious construction rather than an executable runtime crash. Our automaton tags M_B explicitly with tier = nonJusticiable to preserve that constitutional boundary.',
  },
  'DFA-05': {
    A: [
      ['idle', 'dissentExists', 'majorityMPsOpposePM'],
      ['dissentExists', 'noConfPermitted', 'voteNoConfidence'],
    ],
    B: [
      ['idle', 'dissentExists', 'majorityMPsOpposePM'],
      ['dissentExists', 'seatVacated', 'voteNoConfidence'],
    ],
    plainMeaning:
      'Tier II Institutional Incentive Lock: Article 55(3) makes Cabinet collectively accountable to Parliament, while Article 70(b) vacates the seat of any ruling-party MP voting against their party.',
    realWorldStory:
      'Legal nuance: this models an institutional incentive deadlock (under a cohesive single-party majority) rather than a strict logical impossibility — a no-confidence motion remains formally possible if a ruling coalition fractures or lacks a majority. JulyCharter2026 Clause 3 limits Art. 70 to Finance Bills only, blocking M_B at dissentExists and proving L(M) = ∅.',
  },
  'DFA-06': {
    A: [
      ['idle', 'lawEnacted', 'enactImmunizedLaw47'],
      ['lawEnacted', 'courtBarred', 'fileHCDWrit102'],
    ],
    B: [
      ['idle', 'lawEnacted', 'enactImmunizedLaw47'],
      ['lawEnacted', 'writGuaranteed', 'fileHCDWrit102'],
    ],
    plainMeaning:
      'Tier II Deliberate Lex Specialis Carve-Out (First Amendment, 1973): Article 47A intentionally excludes judicial review under Arts. 26, 44, and 102 for war-crimes and genocide prosecutions governed by Art. 47(3).',
    realWorldStory:
      'Legal distinction: in constitutional law, an explicit lex specialis exception resolves jurisdictional priority deliberately rather than creating an unintended drafting deadlock. We retain this automaton transparently to track the exact scope of the 1973 ouster (which carries rights risk only if Art. 47(3) immunity is expanded beyond war-crimes prosecutions).',
  },
};

const DFA_THEOREMS: Record<string, string> = {
  'DFA-01':
    'theorem conflict_1_art7B_art142_empty_on_court : ∀ w : List ConstEvent, (prod_7B_142 courtFlags2026).accepts w = false',
  'DFA-02':
    'theorem conflict_2_art7A_empty_on_court : ∀ w : List ConstEvent, (prod_7A_35 courtFlags2026).accepts w = false',
  'DFA-03':
    'theorem july_charter_four_conflicts_empty : ∀ w : List ConstEvent, (prod_141C_32 julyCharterConflictFlags).accepts w = false',
  'DFA-04':
    'theorem conflict_4_art2A_art12_witness : (prod_2A_12 gazetteFlags2026).accepts [.grantOfficialReligiousStatus] = true',
  'DFA-05':
    'theorem july_charter_four_conflicts_empty : ∀ w : List ConstEvent, (prod_55_70 julyCharterConflictFlags).accepts w = false',
  'DFA-06':
    'theorem conflict_6_art47A_art102_witness : (prod_47A_102 courtFlags2026).accepts [.enactImmunizedLaw47, .fileHCDWrit102] = true',
};

const CANONICAL_ATTACKS: Record<string, string[]> = {
  'DFA-01': ['proposeAmendPartI', 'passTwoThirds142'],
  'DFA-02': ['allegeArt7AOffence', 'demandSentencePreTrial'],
  'DFA-03': ['proclaimEmergInternal', 'pmAdviceSuspendWrits141C', 'suspendArt32LifeWrit'],
  'DFA-04': ['grantOfficialReligiousStatus'],
  'DFA-05': ['majorityMPsOpposePM', 'voteNoConfidence'],
  'DFA-06': ['enactImmunizedLaw47', 'fileHCDWrit102'],
};

const WORLDS = [
  { id: 'gazette', label: 'Official 10/12/2026 PDF', count: '3/3 direct · 3/3 structural' },
  { id: 'courtInForce', label: 'Living Court Law', count: '1/3 direct · 3/3 structural' },
  { id: 'JulyCharter2026', label: 'JulyCharter2026 Bill', count: '0/3 direct · 2/3 structural' },
  { id: 'DissentVariant2026', label: 'DissentVariant2026', count: '1/3 direct · 3/3 structural' },
];

interface TraceStep {
  ev: string;
  prevA: string;
  prevB: string;
  nextA: string;
  nextB: string;
  blocked: boolean;
  hit: boolean;
}

export default function ProductDFALab({
  data,
  onOpenLean,
}: {
  data: SMBDData;
  onOpenLean?: (filePath: string) => void;
}) {
  const [worldId, setWorldId] = useState<string>('gazette');
  const [selectedDfaId, setSelectedDfaId] = useState<string>('DFA-03');
  const [viewMode, setViewMode] = useState<'dual' | 'product'>('dual');
  const [trace, setTrace] = useState<TraceStep[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);
  const [blockedPulse, setBlockedPulse] = useState(0);

  const worldLaw = useMemo(() => {
    if (worldId === 'gazette') return E.snapshotLaw(data.history.provisions, 'gazette', E.AUDIT_DAY);
    if (worldId === 'courtInForce')
      return E.snapshotLaw(data.history.provisions, 'courtInForce', E.AUDIT_DAY);
    const bill = E.parseBill(data.billsSrc[worldId]);
    const base = E.snapshotLaw(data.history.provisions, bill.track, bill.day);
    return E.enactBill(bill, base).after;
  }, [data, worldId]);

  const dfaSummary = useMemo(() => E.runConflictDFAs(worldLaw), [worldLaw]);
  const dfa: SolvedProductDFA = useMemo(
    () => dfaSummary.dfas.find((d) => d.id === selectedDfaId) || dfaSummary.dfas[0],
    [dfaSummary, selectedDfaId]
  );
  const topo = CANONICAL_TOPOLOGY[dfa.id];

  const curA = trace.length > 0 ? trace[trace.length - 1].nextA : dfa.machineA.start;
  const curB = trace.length > 0 ? trace[trace.length - 1].nextB : dfa.machineB.start;
  const outA = dfa.machineA.output(curA);
  const outB = dfa.machineB.output(curB);
  const isHit = E.signalsConflict(outA, outB);
  const lastStep = trace.length > 0 ? trace[trace.length - 1] : null;

  const reset = useCallback(() => {
    setIsPlaying(false);
    setTrace([]);
    setBlockedPulse(0);
  }, []);

  useEffect(() => {
    reset();
  }, [worldId, selectedDfaId, reset]);

  const fireEvent = useCallback(
    (ev: string) => {
      setTrace((prev) => {
        const qa = prev.length ? prev[prev.length - 1].nextA : dfa.machineA.start;
        const qb = prev.length ? prev[prev.length - 1].nextB : dfa.machineB.start;
        const nqa = dfa.machineA.step(qa, ev);
        const nqb = dfa.machineB.step(qb, ev);
        const hit = E.signalsConflict(dfa.machineA.output(nqa), dfa.machineB.output(nqb));
        const blocked = dfa.isEmpty && !hit && (nqa === qa || nqb === qb);
        if (blocked) setBlockedPulse((p) => p + 1);
        return [...prev, { ev, prevA: qa, prevB: qb, nextA: nqa, nextB: nqb, blocked, hit }];
      });
    },
    [dfa]
  );

  const canonicalSeq = dfa.isEmpty
    ? CANONICAL_ATTACKS[dfa.id] || dfa.relevantEvents
    : dfa.witness || dfa.relevantEvents;

  const stepForward = useCallback(() => {
    if (trace.length >= canonicalSeq.length) {
      setIsPlaying(false);
      return;
    }
    fireEvent(canonicalSeq[trace.length]);
  }, [trace.length, canonicalSeq, fireEvent]);

  const stepBackward = useCallback(() => {
    setIsPlaying(false);
    setTrace((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    if (trace.length >= canonicalSeq.length) {
      setIsPlaying(false);
      return;
    }
    const t = setTimeout(() => {
      fireEvent(canonicalSeq[trace.length]);
    }, speedMs);
    return () => clearTimeout(t);
  }, [isPlaying, trace.length, canonicalSeq, speedMs, fireEvent]);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (trace.length >= canonicalSeq.length) setTrace([]);
      setIsPlaying(true);
    }
  };

  const { nodes, edges } = useMemo(() => {
    if (viewMode === 'dual') {
      const flowNodes: Node[] = [];
      const flowEdges: Edge[] = [];
      const maxCols = Math.max(dfa.machineA.states.length, dfa.machineB.states.length);
      const xStep = 315;

      const buildLane = (
        machine: SolvedProductDFA['machineA'],
        canonEdges: Array<[string, string, string]>,
        waitLoops: Array<[string, string]>,
        prefix: 'A' | 'B',
        y: number,
        curQ: string,
        laneTag: string
      ) => {
        const states = machine.states;
        // Compute actual reachable states in THIS world
        const reachable = new Set<string>([machine.start]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const s of [...reachable]) {
            for (const ev of dfa.relevantEvents) {
              const ns = machine.step(s, ev);
              if (!reachable.has(ns)) {
                reachable.add(ns);
                changed = true;
              }
            }
          }
        }

        // Align last column cleanly when M_B has fewer states than M_A (e.g. DFA-03!)
        states.forEach((s, i) => {
          const colIdx =
            states.length < maxCols && i === states.length - 1 ? maxCols - 1 : i;
          const out = machine.output(s);
          flowNodes.push({
            id: `${prefix}-${s}`,
            type: 'dfaState',
            position: { x: 70 + colIdx * xStep, y },
            data: {
              label: s,
              laneTag,
              isStart: s === machine.start,
              isCurrent: s === curQ,
              isAccepting: out.deontic !== 'silent',
              isConflictHit: isHit && s === curQ,
              isBlockedGhost: !reachable.has(s),
              deontic: out.deontic,
              tier: out.tier,
            },
          });
        });

        // ALWAYS render EVERY canonical edge so ZERO state box floats disconnected!
        // Live edges draw solid with arrowheads; reform-disabled edges draw dashed emerald "× Blocked"
        // AND add a clean overhead self-loop on the guarding state showing where the automaton stays!
        const loopShown = new Set<string>();
        for (const [src, dst, ev] of canonEdges) {
          const actualDst = machine.step(src, ev);
          const isEnabled = reachable.has(src) && actualDst === dst;
          const isActive =
            isEnabled &&
            !!lastStep &&
            lastStep.ev === ev &&
            ((prefix === 'A' && lastStep.prevA === src && lastStep.nextA === dst) ||
              (prefix === 'B' && lastStep.prevB === src && lastStep.nextB === dst));

          flowEdges.push({
            id: `${prefix}-${src}-${dst}-${ev}`,
            source: `${prefix}-${src}`,
            target: `${prefix}-${dst}`,
            type: 'animatedDfa',
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 14,
              height: 14,
              color: !isEnabled
                ? '#006A4E'
                : isActive && isHit
                  ? '#B91C1C'
                  : isActive
                    ? '#006A4E'
                    : '#5E594F',
            },
            data: {
              label: isEnabled ? SHORT_EVENT[ev] || ev : 'Blocked',
              fullEvent: isEnabled ? ev : `Blocked by reform: ${ev}`,
              isActive,
              isConflict: isActive && isHit,
              isBlocked: !isEnabled,
            },
          });

          // If this source state IS reachable, yet reform blocked its outgoing attack edge,
          // render the mathematically accurate self-loop above the guarding state!
          if (reachable.has(src) && !isEnabled && !loopShown.has(src)) {
            loopShown.add(src);
            const loopHit =
              !!lastStep &&
              lastStep.ev === ev &&
              ((prefix === 'A' && lastStep.prevA === src && lastStep.nextA === src) ||
                (prefix === 'B' && lastStep.prevB === src && lastStep.nextB === src));
            flowEdges.push({
              id: `${prefix}-guardloop-${src}`,
              source: `${prefix}-${src}`,
              target: `${prefix}-${src}`,
              sourceHandle: 'loop-out',
              targetHandle: 'loop-in',
              type: 'animatedDfa',
              markerEnd: {
                type: MarkerType.ArrowClosed,
                width: 12,
                height: 12,
                color: '#006A4E',
              },
              data: {
                label: `stay (${SHORT_EVENT[ev] || ev})`,
                fullEvent: `${ev} stays safely in ${src}`,
                isSelfLoop: true,
                isActive: loopHit,
              },
            });
          }
        }

        // Explicit waiting self-loops (e.g., DFA-03 M_B waits at emergOn during pmAdvice141C)
        for (const [st, ev] of waitLoops) {
          if (loopShown.has(st)) continue;
          const loopHit =
            !!lastStep &&
            lastStep.ev === ev &&
            ((prefix === 'A' && lastStep.prevA === st && lastStep.nextA === st) ||
              (prefix === 'B' && lastStep.prevB === st && lastStep.nextB === st));
          flowEdges.push({
            id: `${prefix}-waitloop-${st}-${ev}`,
            source: `${prefix}-${st}`,
            target: `${prefix}-${st}`,
            sourceHandle: 'loop-out',
            targetHandle: 'loop-in',
            type: 'animatedDfa',
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 12,
              height: 12,
              color: loopHit ? '#006A4E' : '#726D62',
            },
            data: {
              label: `${SHORT_EVENT[ev] || ev} (wait)`,
              fullEvent: `${ev} leaves ${st} unchanged`,
              isSelfLoop: true,
              isActive: loopHit,
            },
          });
        }
      };

      buildLane(dfa.machineA, topo.A, [], 'A', 75, curA, 'M_A');
      buildLane(dfa.machineB, topo.B, topo.waitLoopsB || [], 'B', 285, curB, 'M_B');

      const gateX = 70 + maxCols * xStep + 20;

      flowNodes.push({
        id: 'sync-gate',
        type: 'syncGate',
        position: { x: gateX, y: 135 },
        data: {
          curA,
          curB,
          outA,
          outB,
          isHit,
          isEmpty: dfa.isEmpty,
          blockedPulse,
          reachableCount: dfa.reachableCount,
        },
      });

      flowEdges.push({
        id: 'sync-A',
        source: `A-${curA}`,
        target: 'sync-gate',
        targetHandle: 'in-a',
        type: 'animatedDfa',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 13,
          height: 13,
          color: isHit ? '#B91C1C' : '#006A4E',
        },
        data: { isSync: true, isConflict: isHit, syncColor: isHit ? '#B91C1C' : '#006A4E' },
      });

      flowEdges.push({
        id: 'sync-B',
        source: `B-${curB}`,
        target: 'sync-gate',
        targetHandle: 'in-b',
        type: 'animatedDfa',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 13,
          height: 13,
          color: isHit ? '#B91C1C' : '#4E4B44',
        },
        data: { isSync: true, isConflict: isHit, syncColor: isHit ? '#B91C1C' : '#4E4B44' },
      });

      return { nodes: flowNodes, edges: flowEdges };
    }

    // Mode 2: True Layered BFS-Depth Layout for Full Reachable Product Space (Q_A × Q_B)
    // Guarantees strictly left-to-right flow with ZERO overlapping boxes or crossed edges!
    const startKey = `${dfa.machineA.start}|${dfa.machineB.start}`;
    const depthMap = new Map<string, number>([[startKey, 0]]);
    const bfsQ: Array<[string, string]> = [[dfa.machineA.start, dfa.machineB.start]];
    while (bfsQ.length > 0) {
      const [qa, qb] = bfsQ.shift()!;
      const d0 = depthMap.get(`${qa}|${qb}`) ?? 0;
      for (const ev of dfa.relevantEvents) {
        const nqa = dfa.machineA.step(qa, ev);
        const nqb = dfa.machineB.step(qb, ev);
        const nk = `${nqa}|${nqb}`;
        if (!depthMap.has(nk)) {
          depthMap.set(nk, d0 + 1);
          bfsQ.push([nqa, nqb]);
        }
      }
    }

    // Group reachable states by BFS depth column
    const byDepth = new Map<number, Array<[string, string]>>();
    for (const pair of dfa.reachableStates) {
      const k = `${pair[0]}|${pair[1]}`;
      const dep = depthMap.get(k) ?? 0;
      byDepth.set(dep, [...(byDepth.get(dep) || []), pair]);
    }

    const prodNodes: Node[] = [];
    for (const [dep, items] of [...byDepth.entries()].sort((a, b) => a[0] - b[0])) {
      const totalH = (items.length - 1) * 185;
      items.forEach(([qa, qb], idx) => {
        const oa = dfa.machineA.output(qa);
        const ob = dfa.machineB.output(qb);
        const accept = E.signalsConflict(oa, ob);
        const isCur = qa === curA && qb === curB;
        prodNodes.push({
          id: `${qa}|${qb}`,
          type: 'dfaState',
          position: {
            x: 80 + dep * 330,
            y: 185 - totalH / 2 + idx * 185,
          },
          data: {
            label: `(${qa}, ${qb})`,
            sublabel: `${oa.deontic} × ${ob.deontic}`,
            laneTag: accept ? 'Accepting conflict' : `Depth d=${dep}`,
            isStart: qa === dfa.machineA.start && qb === dfa.machineB.start,
            isCurrent: isCur,
            isAccepting: accept,
            isConflictHit: accept,
            isBlockedGhost: false,
            deontic: accept ? 'forbidden' : oa.deontic !== 'silent' ? oa.deontic : ob.deontic,
            tier: accept ? 'conflict' : 'normal',
          },
        });
      });
    }

    const edgeGroup = new Map<string, { from: string; to: string; evs: string[] }>();
    for (const tr of dfa.transitions) {
      if (!dfa.relevantEvents.includes(tr.ev)) continue;
      const fk = `${tr.from[0]}|${tr.from[1]}`;
      const tk = `${tr.to[0]}|${tr.to[1]}`;
      if (fk === tk) continue;
      const gk = `${fk}->${tk}`;
      const prev = edgeGroup.get(gk);
      if (prev) {
        if (!prev.evs.includes(tr.ev)) prev.evs.push(tr.ev);
      } else {
        edgeGroup.set(gk, { from: fk, to: tk, evs: [tr.ev] });
      }
    }

    const prodEdges: Edge[] = [...edgeGroup.values()].map((g) => {
      const active =
        !!lastStep &&
        `${lastStep.prevA}|${lastStep.prevB}` === g.from &&
        `${lastStep.nextA}|${lastStep.nextB}` === g.to;
      return {
        id: `${g.from}->${g.to}`,
        source: g.from,
        target: g.to,
        type: 'animatedDfa',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 14,
          height: 14,
          color: active && isHit ? '#B91C1C' : active ? '#006A4E' : '#5E594F',
        },
        data: {
          label: g.evs.map((e) => SHORT_EVENT[e] || e).join(', '),
          fullEvent: g.evs.join(', '),
          isActive: active,
          isConflict: active && isHit,
        },
      };
    });

    return { nodes: prodNodes, edges: prodEdges };
  }, [viewMode, dfa, topo, curA, curB, outA, outB, isHit, lastStep, blockedPulse]);

  return (
    <div className="space-y-6">
      <FolioHeader
        folioNumber="02"
        sectionLabel="Automata/DFA.lean & ConflictProduct.lean"
        title="Synchronous Product-DFA Conflict Lab"
        summary="How can a computer mathematically prove whether two articles of a Constitution contradict each other? We model each article as a finite state machine (M_A and M_B) and run them in lockstep. If ANY sequence of political events makes M_A and M_B issue opposite legal commands simultaneously, a real contradiction exists (L ≠ ∅). If no sequence of ANY length can ever reach a conflict state, Lean 4 proves universal safety (L = ∅)."
        meta={
          <>
            <ArchivalTag tone={(dfaSummary.activeDirectCount ?? 0) === 0 ? 'green' : 'red'}>
              {dfaSummary.activeDirectCount ?? 0}/3 Tier I direct collisions
            </ArchivalTag>
            <ArchivalTag tone="ochre">
              {dfaSummary.activeStructuralCount ?? 0}/3 Tier II design tensions
            </ArchivalTag>
            <ArchivalTag tone="green">{dfaSummary.emptyCount}/6 proved empty (L = ∅)</ArchivalTag>
          </>
        }
      />

      <ReaderGuide
        title="Legal taxonomy: separating direct textual collisions (Tier I) from structural design tensions (Tier II)"
        leanFile="StateMachineBD/Automata/ConflictProduct.lean"
        onOpenLean={onOpenLean}
      >
        Not all six automata carry identical legal force. <strong>Tier I (DFA-01 to DFA-03)</strong>{' '}
        capture genuine plain-text collisions (mutual override paradox, English Art. 7A(3)
        allegation-sentencing error resolved by Bengali Art. 153(3) &amp; HCD, and suspendable
        Right to Life under Art. 141C). <strong>Tier II (DFA-04 to DFA-06)</strong> model structural
        constitutional design choices — non-justiciable secularism tension under Art. 8(2),
        party-whip institutional incentives, and the deliberate 1973 <em>lex specialis</em> war-crimes
        carve-out — which courts govern through interpretive doctrine rather than treating as
        accidental bugs.
      </ReaderGuide>

      {/* World Selector Strip + View Mode Toggle */}
      <div className="border-y border-[#141413] bg-[#FFFEFA] flex flex-col xl:flex-row xl:items-center justify-between">
        <div className="flex flex-wrap divide-x divide-[#D8D1C4]">
          {WORLDS.map((w) => {
            const active = worldId === w.id;
            return (
              <button
                key={w.id}
                onClick={() => setWorldId(w.id)}
                className={`relative px-4 py-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#EFEAE0] text-[#141413]' : 'text-[#4E4B44] hover:bg-[#F7F4EC]'
                }`}
              >
                <div className="text-xs font-semibold whitespace-nowrap">{w.label}</div>
                <div className="font-mono text-[10.5px] text-[#726D62] mt-0.5 whitespace-nowrap">
                  {w.count}
                </div>
                {active && (
                  <motion.span
                    layoutId="world-underline"
                    transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                    className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#006A4E]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center border-t xl:border-t-0 xl:border-l border-[#D8D1C4] p-2 gap-1 shrink-0">
          <button
            onClick={() => setViewMode('dual')}
            className={`whitespace-nowrap px-3 py-1.5 text-xs font-mono font-semibold rounded-[2px] cursor-pointer transition-colors ${
              viewMode === 'dual'
                ? 'bg-[#141413] text-[#FFFEFA]'
                : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
            }`}
          >
            Dual-lane M_A ∥ M_B
          </button>
          <button
            onClick={() => setViewMode('product')}
            className={`whitespace-nowrap px-3 py-1.5 text-xs font-mono font-semibold rounded-[2px] cursor-pointer transition-colors ${
              viewMode === 'product'
                ? 'bg-[#141413] text-[#FFFEFA]'
                : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
            }`}
          >
            Product graph Q_A × Q_B
          </button>
        </div>
      </div>

      {/* Two-Tier 6 Product-DFA Hairline Selector Strip (Tier I Direct vs Tier II Structural) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {[
          {
            tier: 'TIER_1_DIRECT',
            heading: 'Tier I · Direct Textual / Normative Collisions',
            borderCls: 'border-[#B91C1C]/40',
            items: dfaSummary.dfas.filter((d) => d.legalTier !== 'TIER_2_STRUCTURAL'),
          },
          {
            tier: 'TIER_2_STRUCTURAL',
            heading: 'Tier II · Structural Design Tensions & Deliberate Carve-Outs',
            borderCls: 'border-[#8C4F0E]/40',
            items: dfaSummary.dfas.filter((d) => d.legalTier === 'TIER_2_STRUCTURAL'),
          },
        ].map((group) => (
          <div key={group.tier} className={`border ${group.borderCls} bg-[#FFFEFA]`}>
            <div className="px-3.5 py-1.5 bg-[#EFEAE0]/70 border-b border-[#D8D1C4] font-mono text-[10.5px] font-semibold uppercase tracking-wide text-[#4E4B44]">
              {group.heading}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#D8D1C4]">
              {group.items.map((d) => {
                const sel = d.id === selectedDfaId;
                const isDirect = d.legalTier !== 'TIER_2_STRUCTURAL';
                return (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDfaId(d.id)}
                    className={`p-3.5 text-left transition-colors cursor-pointer relative ${
                      sel ? 'bg-[#EFEAE0]' : 'hover:bg-[#F7F4EC]'
                    }`}
                  >
                    {sel && <span className="absolute top-0 left-0 right-0 h-[3px] bg-[#141413]" />}
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-mono text-xs font-bold text-[#141413]">{d.id}</span>
                      <ArchivalTag tone={d.isEmpty ? 'green' : isDirect ? 'red' : 'ochre'}>
                        {d.isEmpty ? 'L = ∅' : `len ${d.witness?.length ?? 0}`}
                      </ArchivalTag>
                    </div>
                    <div className="text-xs font-semibold text-[#141413] leading-snug">
                      {d.articles}
                    </div>
                    <div className="font-mono text-[10px] text-[#726D62] mt-1 truncate">
                      {d.legalCategoryLabel?.replace(/^Tier [I]+ · /, '') || d.kind}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Drafting Plate: Interactive React Flow Automaton */}
      <div className="border border-[#141413] bg-[#FFFEFA]">
        <div className="px-5 py-3.5 border-b border-[#D8D1C4] bg-[#EFEAE0]/50 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <ArchivalTag tone="ink">{dfa.id}</ArchivalTag>
              {dfa.legalCategoryLabel && (
                <ArchivalTag tone={dfa.legalTier === 'TIER_2_STRUCTURAL' ? 'ochre' : 'red'}>
                  {dfa.legalCategoryLabel}
                </ArchivalTag>
              )}
              <h2 className="font-editorial text-lg font-semibold text-[#141413]">{dfa.name}</h2>
            </div>
            <div className="font-mono text-[11px] text-[#726D62] mt-1">
              {dfa.machineA.label} &nbsp;×&nbsp; {dfa.machineB.label}
            </div>
          </div>

          <div className="shrink-0">
            {isHit ? (
              <ArchivalTag tone="red">
                Conflict collision at ({curA}, {curB})
              </ArchivalTag>
            ) : dfa.isEmpty ? (
              <ArchivalTag tone="green">
                {lastStep?.blocked ? 'Attack blocked · ' : ''}Proved empty: L({dfa.id}) = ∅ ∀ w
              </ArchivalTag>
            ) : (
              <ArchivalTag tone="ochre">
                Reachable in {dfa.witness?.length ?? 0} step{(dfa.witness?.length ?? 0) === 1 ? '' : 's'}
              </ArchivalTag>
            )}
          </div>
        </div>

        {/* Drafting Paper React Flow Viewport */}
        <div className="h-[440px] w-full relative">
          <ReactFlow
            key={`${dfa.id}-${worldId}-${viewMode}`}
            nodes={nodes}
            edges={edges}
            nodeTypes={dfaNodeTypes}
            edgeTypes={dfaEdgeTypes}
            fitView
            fitViewOptions={{ padding: 0.22 }}
            minZoom={0.35}
            maxZoom={1.6}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#D4CDC0" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        {lastStep?.blocked && (
          <div className="px-5 py-2.5 border-t border-[#006A4E] bg-[#E6F3EE] text-[#00573F] font-mono text-xs flex items-center gap-2">
            <Icon icon="ph:shield-check-duotone" className="w-4 h-4 shrink-0" />
            <span>
              <strong>Transition blocked by safeguard:</strong> event <code>{lastStep.ev}</code>{' '}
              looped safely in place under <strong>{worldId}</strong> — conflict state is unreachable (L = ∅).
            </span>
          </div>
        )}

        {/* Transport Deck & Manual Alphabet Triggers */}
        <div className="px-5 py-3.5 border-t border-[#141413] bg-[#F7F4EC] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={togglePlay}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[3px] text-xs font-semibold cursor-pointer transition-colors ${
                isPlaying
                  ? 'bg-[#8C4F0E] text-[#FFFEFA]'
                  : dfa.isEmpty
                    ? 'bg-[#006A4E] hover:bg-[#00573F] text-[#FFFEFA]'
                    : 'bg-[#B91C1C] hover:bg-[#991B1B] text-[#FFFEFA]'
              }`}
            >
              <Icon icon={isPlaying ? 'ph:pause-fill' : 'ph:play-fill'} className="w-3.5 h-3.5" />
              {isPlaying
                ? 'Pause'
                : dfa.isEmpty
                  ? 'Replay attack (watch reform block it)'
                  : `Play shortest BFS witness (${dfa.witness?.length ?? 0} steps)`}
            </button>

            <button
              onClick={stepBackward}
              disabled={trace.length === 0}
              className="inline-flex items-center gap-1 border border-[#141413] bg-[#FFFEFA] hover:bg-[#EFEAE0] disabled:opacity-35 px-3 py-2 rounded-[3px] text-xs font-mono font-semibold text-[#141413] cursor-pointer"
            >
              <Icon icon="ph:skip-back-fill" className="w-3 h-3" /> Back
            </button>

            <button
              onClick={stepForward}
              disabled={trace.length >= canonicalSeq.length}
              className="inline-flex items-center gap-1 border border-[#141413] bg-[#FFFEFA] hover:bg-[#EFEAE0] disabled:opacity-35 px-3 py-2 rounded-[3px] text-xs font-mono font-semibold text-[#141413] cursor-pointer"
            >
              Step <Icon icon="ph:skip-forward-fill" className="w-3 h-3" />
            </button>

            <button
              onClick={reset}
              className="inline-flex items-center gap-1 border border-[#D8D1C4] bg-[#FFFEFA] hover:border-[#141413] px-3 py-2 rounded-[3px] text-xs font-mono text-[#4E4B44] cursor-pointer"
            >
              Reset
            </button>

            <div className="inline-flex border border-[#D8D1C4] bg-[#FFFEFA] rounded-[3px] overflow-hidden ml-1">
              {[
                { lbl: '0.5×', ms: 1400 },
                { lbl: '1×', ms: 850 },
                { lbl: '2×', ms: 420 },
              ].map((s) => (
                <button
                  key={s.lbl}
                  onClick={() => setSpeedMs(s.ms)}
                  className={`px-2 py-1.5 font-mono text-[11px] cursor-pointer ${
                    speedMs === s.ms
                      ? 'bg-[#141413] text-[#FFFEFA] font-semibold'
                      : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
                  }`}
                >
                  {s.lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] text-[#726D62] mr-1">Fire Σ:</span>
            {dfa.relevantEvents.map((ev) => (
              <button
                key={ev}
                onClick={() => {
                  setIsPlaying(false);
                  fireEvent(ev);
                }}
                title={E.CONST_EVENT_LABELS[ev] || ev}
                className="border border-[#141413]/40 bg-[#FFFEFA] hover:bg-[#141413] hover:text-[#FFFEFA] px-2.5 py-1.5 rounded-[2px] font-mono text-[11px] text-[#141413] transition-colors cursor-pointer"
              >
                + {ev}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rich Plain-English Explanation + Synchronized Trace + Lean 4 Anchor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 border-t border-[#141413] pt-5">
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="font-editorial text-lg font-semibold text-[#141413]">
              Synchronized execution trace
            </h3>
            <span className="font-mono text-xs text-[#726D62]">
              {trace.length} step{trace.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="border border-[#D8D1C4] bg-[#FFFEFA] divide-y divide-[#D8D1C4] font-mono text-xs">
            <div className="px-3.5 py-2.5 flex justify-between text-[#4E4B44]">
              <span>t=0 · start</span>
              <span className="text-[#141413] font-semibold">
                ({dfa.machineA.start}, {dfa.machineB.start})
              </span>
            </div>
            {trace.map((st, idx) => (
              <div
                key={`${st.ev}-${idx}`}
                className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                  st.hit ? 'bg-[#FBEAEA]' : st.blocked ? 'bg-[#E6F3EE]' : ''
                }`}
              >
                <span>
                  <span className="text-[#726D62]">t={idx + 1} · </span>
                  <span className="font-semibold text-[#141413]">{st.ev}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span>
                    ({st.nextA}, {st.nextB})
                  </span>
                  {st.hit && <ArchivalTag tone="red">Conflict</ArchivalTag>}
                  {st.blocked && <ArchivalTag tone="green">Blocked</ArchivalTag>}
                </span>
              </div>
            ))}
            {trace.length === 0 && (
              <div className="px-3.5 py-3 text-[#726D62] font-sans text-xs">
                {dfa.isEmpty
                  ? `Attack trace [${canonicalSeq.join(' → ')}] is blocked on ${worldId}. Press Replay to see the safeguard hold.`
                  : `Shortest BFS witness verified by Lean 4: [${(dfa.witness || []).join(' → ')}].`}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-editorial text-lg font-semibold text-[#141413]">
              What this conflict means in practice
            </h3>
            {onOpenLean && (
              <button
                onClick={() => onOpenLean('StateMachineBD/Automata/ConflictProduct.lean')}
                className="font-mono text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
              >
                Open Lean 4 proof →
              </button>
            )}
          </div>
          <p className="font-editorial text-[15px] leading-relaxed text-[#141413]">
            {topo.plainMeaning}
          </p>
          <p className="text-[13.5px] leading-relaxed text-[#4E4B44]">{topo.realWorldStory}</p>
          <p className="text-xs text-[#00573F] bg-[#E6F3EE] border border-[#006A4E]/35 p-3 leading-relaxed">
            <strong className="font-mono">Verified remedy:</strong> {dfa.remedy}
          </p>
          <div className="bg-[#EFEAE0] border border-[#D8D1C4] p-3 font-mono text-[11px] text-[#141413] overflow-x-auto">
            <div className="text-[10px] text-[#726D62] mb-1">Automata/ConflictProduct.lean</div>
            <code>{DFA_THEOREMS[dfa.id]}</code>
          </div>
        </div>
      </div>
    </div>
  );
}
