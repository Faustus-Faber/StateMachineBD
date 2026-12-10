import { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  MarkerType,
  type Edge,
  type Node,
} from '@xyflow/react';
import { Icon } from '@iconify/react';
import type { SMBDData } from '../types';
import { ArchivalTag, FolioHeader, FolioRule, ReaderGuide } from '../components/ui';

const STATUTE_LAYOUT = [
  { key: 'Constitution', id: 'constitution_1972', title: 'Constitution of Bangladesh, 1972', x: 430, y: 12 },
  { key: 'Penal Code', id: 'penal_code_1860', title: 'The Penal Code, 1860', x: 10, y: 155 },
  { key: 'Evidence Act', id: 'evidence_act_1872', title: 'The Evidence Act, 1872', x: 430, y: 225 },
  { key: 'General Clauses Act', id: 'general_clauses_1897', title: 'General Clauses Act, 1897', x: 850, y: 155 },
  { key: 'Code of Criminal Procedure', id: 'crpc_1898', title: 'Code of Criminal Procedure, 1898', x: 10, y: 350 },
  { key: 'Code of Civil Procedure', id: 'cpc_1908', title: 'Code of Civil Procedure, 1908', x: 430, y: 385 },
  { key: 'Essential Commodities Act', id: 'essential_commodities_1956', title: 'Control of Essential Commodities, 1956', x: 850, y: 350 },
  { key: 'State Acquisition Bonds', id: 'state_acquisition_bonds_1957', title: 'State Acquisition (Bonds) Act, 1957', x: 195, y: 505 },
  { key: 'Essential Services Ord', id: 'essential_services_1958', title: 'Essential Services (2nd) Ord, 1958', x: 665, y: 505 },
];

export default function CentralStatutesPage({
  data,
  onOpenLean,
}: {
  data: SMBDData;
  onOpenLean?: (filePath: string) => void;
}) {
  const [repealedKey, setRepealedKey] = useState('Penal Code');
  const [ghostSearch, setGhostSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');

  const statById = useMemo(
    () => Object.fromEntries(data.central.statutes.map((s) => [s.id, s])),
    [data]
  );

  const { nodes, edges } = useMemo(() => {
    const flowNodes: Node[] = STATUTE_LAYOUT.map((st) => {
      const entry = statById[st.id];
      const deps = entry?.dependencies || {};
      const brokenCount = deps[repealedKey] || 0;
      const isRepealed = st.key === repealedKey;
      const isBroken = !isRepealed && brokenCount > 0;

      return {
        id: st.key,
        position: { x: st.x, y: st.y },
        zIndex: 10,
        data: {
          label: (
            <div className="text-left px-1 py-0.5">
              <div className="font-semibold text-[12px] text-[#141413] leading-snug">
                {st.title}
              </div>
              <div className="mt-1.5">
                <span
                  className={`inline-block rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                    isRepealed
                      ? 'bg-[#B91C1C] text-[#FFFEFA] border-[#B91C1C]'
                      : isBroken
                        ? 'bg-[#FBF3E4] text-[#7A440B] border-[#8C4F0E]/50'
                        : 'bg-[#E6F3EE] text-[#00573F] border-[#006A4E]/40'
                  }`}
                >
                  {isRepealed
                    ? 'Repeal target'
                    : isBroken
                      ? `Breaks ${brokenCount}× citations`
                      : 'Unaffected'}
                </span>
              </div>
            </div>
          ),
        },
        style: {
          width: 260,
          borderRadius: 3,
          padding: 9,
          background: isRepealed ? '#FBEAEA' : isBroken ? '#FFFBF2' : '#FFFEFA',
          border: isRepealed
            ? '2px solid #B91C1C'
            : isBroken
              ? '1.5px solid #8C4F0E'
              : '1px solid #141413',
          boxShadow: 'none',
          cursor: 'pointer',
        },
      };
    });

    const flowEdges: Edge[] = [];
    for (const st of STATUTE_LAYOUT) {
      const entry = statById[st.id];
      const deps = entry?.dependencies || {};
      for (const [dstKey, count] of Object.entries(deps)) {
        if (!count || dstKey === st.key) continue;
        const isBrokenEdge = dstKey === repealedKey;
        if (!isBrokenEdge) continue; // Show active broken dependency flows cleanly without background spaghetti!
        flowEdges.push({
          id: `${st.key}->${dstKey}`,
          source: st.key,
          target: dstKey,
          type: 'default',
          animated: true,
          zIndex: 2,
          label: `${count}× broken`,
          labelStyle: { fill: '#7A440B', fontFamily: 'IBM Plex Mono', fontSize: 10, fontWeight: 700 },
          labelBgStyle: { fill: '#FBF3E4', stroke: '#8C4F0E', strokeWidth: 0.75 },
          style: {
            stroke: '#B91C1C',
            strokeWidth: 2,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#B91C1C',
          },
        });
      }
    }

    return { nodes: flowNodes, edges: flowEdges };
  }, [statById, repealedKey]);

  const brokenLinks = useMemo(
    () => data.central.cross_statute_citations.filter((c) => c.dst_name === repealedKey),
    [data, repealedKey]
  );

  const filteredGhosts = useMemo(() => {
    const q = ghostSearch.trim().toLowerCase();
    return data.central.colonial_ghosts.filter((g) => {
      if (catFilter !== 'ALL' && g.legal_category !== catFilter) return false;
      if (!q) return true;
      return (
        g.statute_title.toLowerCase().includes(q) ||
        g.needle.toLowerCase().includes(q) ||
        g.kind.toLowerCase().includes(q) ||
        (g.legal_note || '').toLowerCase().includes(q)
      );
    });
  }, [data, ghostSearch, catFilter]);

  const catMeta: Record<string, { label: string; tone: 'red' | 'ochre' | 'muted' }> = {
    encoding_or_adaptation_bug: { label: 'Encoding / Adaptation Bug', tone: 'red' },
    obsolete_imperial_or_currency: { label: 'Obsolete Imperial / Currency', tone: 'ochre' },
    historical_adaptation_citation: { label: 'Historical Adaptation Citation', tone: 'muted' },
  };

  return (
    <div className="space-y-9">
      <FolioHeader
        folioNumber="07"
        sectionLabel="Central/ColonialGhosts.lean & StatuteCascade.lean"
        title="Repeal-a-Law Dependency Cascade & 14 Colonial Ghosts"
        summary="Click any of the nine living Bangladesh Central Acts in the drafting graph below to simulate repealing it — watch animated redline edges trace every broken cross-statute citation with Lean-proved byte offsets."
        meta={
          <>
            <ArchivalTag tone="red">3 encoding / adaptation bugs</ArchivalTag>
            <ArchivalTag tone="ochre">6 obsolete remnants</ArchivalTag>
            <ArchivalTag tone="muted">5 historical citations</ArchivalTag>
            <ArchivalTag tone="ink">33 cascade links proved</ArchivalTag>
          </>
        }
      />

      <ReaderGuide
        title="Distinguishing real statutory defects from intentionally preserved historical titles"
        leanFile="StateMachineBD/Central/ColonialGhosts.lean"
        onOpenLean={onOpenLean}
      >
        Bangladesh&apos;s core legal codes span 1860 to 1974. Click any statute box below (such as{' '}
        <strong>The Penal Code, 1860</strong>) to trace how repealing it breaks cross-statute
        citations (e.g., CrPC 1898 cites the Penal Code 81 times). Below the graph, Lean 4&apos;s{' '}
        <code>ghost_category_partition</code> theorem classifies all 14 passages transparently:{' '}
        <strong>3 genuine encoding/adaptation bugs</strong> (<code>&ldquo;Company&apos;s taka is the Queen&apos;s coin&rdquo;</code>,
        UTF-8 mojibake <code>&ldquo;shallð-&rdquo;</code>),{' '}
        <strong>6 obsolete imperial/currency remnants</strong> (<code>&ldquo;Her Majesty&apos;s dominions&rdquo;</code>,
        pre-1971 <code>&ldquo;rupees&rdquo;</code> penalties, 1956 Pakistan Constitution), and{' '}
        <strong>5 historical adaptation citations</strong> (such as <em>&ldquo;East Pakistan Act&rdquo;</em>{' '}
        short titles and <em>&ldquo;Dacca Metropolitan Police Ordinance, 1976&rdquo;</em> preserved
        intentionally under Bangladesh adaptation orders rather than accidental typos).
      </ReaderGuide>

      {/* Interactive React Flow Drafting Plate */}
      <div className="border border-[#141413] bg-[#FFFEFA]">
        <div className="px-5 py-3 border-b border-[#D8D1C4] bg-[#EFEAE0]/60 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-[#141413]">
            Simulated repeal target:{' '}
            <span className="font-mono text-[#991B1B]">{repealedKey}</span>
          </div>
          <span className="font-mono text-xs text-[#726D62]">
            Click any statute plate below to switch repeal target
          </span>
        </div>

        <div className="h-[460px] w-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodeClick={(_, node) => setRepealedKey(node.id)}
            fitView
            fitViewOptions={{ padding: 0.14 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#D4CDC0" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="p-4 border-t border-[#141413] bg-[#F7F4EC]">
          <div className="font-mono text-xs font-semibold text-[#141413] mb-3">
            Broken verbatim citations ({brokenLinks.length} Lean-proved samples)
          </div>
          {brokenLinks.length === 0 ? (
            <div className="font-mono text-xs text-[#00573F]">
              Repealing &ldquo;{repealedKey}&rdquo; leaves 0 dangling citations in our 9-Act corpus.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto">
              {brokenLinks.map((l, i) => (
                <div key={i} className="bg-[#FFFEFA] border border-[#D8D1C4] p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#141413]">{l.src_title}</span>
                    <ArchivalTag tone="ochre">{l.total_mentions}× mentions</ArchivalTag>
                  </div>
                  <div className="font-editorial text-[13.5px] text-[#4E4B44]">
                    &ldquo;&hellip;{l.snippet.replace(/\\\*/g, '*')}&hellip;&rdquo;
                  </div>
                  <div className="font-mono text-[10.5px] text-[#726D62]">@byte {l.byte_pos}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 14 Living Colonial & Historical Passages Ledger */}
      <FolioRule
        title="14 passages across living Acts — separated by legal cleanup priority"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#141413] bg-[#FFFEFA] rounded-[2px] overflow-hidden">
              {[
                { id: 'ALL', lbl: 'All 14' },
                { id: 'encoding_or_adaptation_bug', lbl: '3 Bugs' },
                { id: 'obsolete_imperial_or_currency', lbl: '6 Obsolete' },
                { id: 'historical_adaptation_citation', lbl: '5 Historical' },
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => setCatFilter(b.id)}
                  className={`px-2.5 py-1.5 text-xs font-mono cursor-pointer transition-colors ${
                    catFilter === b.id
                      ? 'bg-[#141413] text-[#FFFEFA] font-semibold'
                      : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
                  }`}
                >
                  {b.lbl}
                </button>
              ))}
            </div>
            <div className="relative">
              <Icon
                icon="ph:magnifying-glass"
                className="w-3.5 h-3.5 text-[#726D62] absolute left-2.5 top-1/2 -translate-y-1/2"
              />
              <input
                value={ghostSearch}
                onChange={(e) => setGhostSearch(e.target.value)}
                placeholder="Filter statute or phrase…"
                className="border border-[#D8D1C4] focus:border-[#141413] bg-[#FFFEFA] pl-8 pr-3 py-1.5 text-xs font-mono text-[#141413] w-48 rounded-[2px] focus:outline-none"
              />
            </div>
          </div>
        }
      >
        <div className="border border-[#D8D1C4] bg-[#FFFEFA] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#141413] bg-[#EFEAE0]/70 font-mono text-[11px] text-[#4E4B44]">
                <th className="py-2.5 px-4">Living Act &amp; section</th>
                <th className="py-2.5 px-4">Legal classification</th>
                <th className="py-2.5 px-4">Verbatim enacted passage &amp; context</th>
                <th className="py-2.5 px-4">SHA-256</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D1C4]">
              {filteredGhosts.map((g, i) => {
                const cleanSnip = g.snippet.replace(/\\\*/g, '*');
                const cleanNeedle = g.needle.replace(/\\\*/g, '*');
                const idx = cleanSnip.indexOf(cleanNeedle);
                const cm = catMeta[g.legal_category || ''] || { label: g.kind, tone: 'ochre' as const };
                return (
                  <tr key={i} className="hover:bg-[#F7F4EC]">
                    <td className="py-3 px-4 align-top">
                      <div className="font-semibold text-[#141413]">{g.statute_title}</div>
                      <div className="font-mono text-[11px] text-[#726D62] mt-0.5">
                        {g.section} ·{' '}
                        <a
                          href={g.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#006A4E] hover:underline"
                        >
                          bdlaws ↗
                        </a>
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top space-y-1">
                      <ArchivalTag tone={cm.tone}>{cm.label}</ArchivalTag>
                      <div className="font-mono text-[10px] text-[#726D62]">{g.kind}</div>
                    </td>
                    <td className="py-3 px-4 align-top max-w-xl space-y-1">
                      <div className="font-editorial text-[14px] text-[#141413] leading-relaxed">
                        &hellip;
                        {idx === -1 ? (
                          cleanSnip
                        ) : (
                          <>
                            {cleanSnip.slice(0, idx)}
                            <mark className="bg-[#FBEAEA] text-[#991B1B] px-1 border-b border-[#B91C1C]">
                              {cleanNeedle}
                            </mark>
                            {cleanSnip.slice(idx + cleanNeedle.length)}
                          </>
                        )}
                        &hellip;
                      </div>
                      {g.legal_note && (
                        <div className="text-[11.5px] text-[#4E4B44] leading-snug">
                          {g.legal_note}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 align-top font-mono text-[11px] text-[#726D62]">
                      {g.raw_sha256.slice(0, 14)}…
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </FolioRule>
    </div>
  );
}
