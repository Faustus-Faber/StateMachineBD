import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Icon } from '@iconify/react';
import type { SMBDData } from '../types';
import { ArchivalTag, FolioHeader, FolioRule, ReaderGuide } from '../components/ui';

export default function NormsRefsPage({
  data,
  onOpenLean,
}: {
  data: SMBDData;
  onOpenLean?: (filePath: string) => void;
}) {
  const [actor, setActor] = useState('ALL');
  const [kind, setKind] = useState('ALL');
  const [search, setSearch] = useState('');

  const actorChart = useMemo(
    () =>
      Object.entries(data.rulesSummary.actor_counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([name, count]) => ({ name, count })),
    [data]
  );

  const kindChart = useMemo(
    () =>
      Object.entries(data.rulesSummary.kind_counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([name, count]) => ({ name, count })),
    [data]
  );

  const actors = useMemo(
    () => [
      'ALL',
      ...Object.keys(data.rulesSummary.actor_counts).sort(
        (a, b) => data.rulesSummary.actor_counts[b] - data.rulesSummary.actor_counts[a]
      ),
    ],
    [data]
  );

  const kinds = useMemo(
    () => [
      'ALL',
      ...Object.keys(data.rulesSummary.kind_counts).sort(
        (a, b) => data.rulesSummary.kind_counts[b] - data.rulesSummary.kind_counts[a]
      ),
    ],
    [data]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.norms.filter(
      (n) =>
        (actor === 'ALL' || n.actor === actor) &&
        (kind === 'ALL' || n.kind === kind) &&
        (!q || n.quote.toLowerCase().includes(q) || n.art.toLowerCase().includes(q))
    );
  }, [data, actor, kind, search]);

  return (
    <div className="space-y-9">
      <FolioHeader
        folioNumber="08"
        sectionLabel="Refs.lean & Rules/*.lean · 172 Active Provisions (173 Dual-Track − Art. 92A)"
        title={`${data.meta.deonticNorms} Clause-Complete Deontic Norms & Reference Graph`}
        summary="Every enacted clause across all 172 active constitutional provisions (the 173 dual-track corpus minus doubly-omitted Art. 92A; 167 active on gazette, 170 active on courtInForce) is typed by constitutional actor and deontic modality — proved 100% verbatim-quoted (all_rules_quote) and 100% clause-complete with zero skipped clauses (all_rules_complete)."
        meta={
          <>
            <ArchivalTag tone="green">{data.refsSummary.landing_count} landing refs</ArchivalTag>
            <ArchivalTag tone={data.refsSummary.dangling_court.length === 0 ? 'green' : 'red'}>
              {data.refsSummary.dangling_court.length} dangling pointers
            </ArchivalTag>
          </>
        }
      />

      <ReaderGuide
        title="How to read this constitutional power map"
        leanFile="StateMachineBD/Refs.lean"
        onOpenLean={onOpenLean}
      >
        We decomposed every active article of the Constitution into{' '}
        <strong>{data.meta.deonticNorms} atomic legal norms</strong> and classified who holds each
        power (<code>President</code>, <code>Parliament</code>, <code>Prime Minister</code>,{' '}
        <code>Supreme Court</code>, <code>Citizens</code>) and what kind of rule it is (
        <code>duty</code>, <code>prohibition</code>, <code>override</code>, <code>right</code>).
        Filter by <code>override</code> to see all 20 &ldquo;Notwithstanding&rdquo; super-clauses in
        one view.
      </ReaderGuide>

      {/* Reference Integrity Callout */}
      <div className="border-2 border-[#006A4E] bg-[#E6F3EE] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono text-xs font-semibold text-[#00573F]">
            100% Cross-Article Reference Integrity · Refs.lean
          </div>
          <h2 className="font-editorial text-xl font-semibold text-[#141413]">
            All {data.refsSummary.landing_count} cross-article references land cleanly — zero live
            dangling pointers
          </h2>
          <p className="text-xs text-[#4E4B44] max-w-3xl leading-relaxed">
            Section 19(a) of the <strong>Twelfth Amendment Act, 1991</strong> explicitly excised{' '}
            <code>&ldquo;, 58, 80, 92A&rdquo;</code> from Article 142(1A) on 18 September 1991,
            narrowing the referendum list to{' '}
            <code>&ldquo;the Preamble or any provisions of articles 8, 48 or 56 or this article&rdquo;</code>.
            When the 17 Dec 2024 High Court verdict (upheld by the Appellate Division on 9 Jul 2026)
            restored the 12th Amendment referendum clause, it left{' '}
            <strong>0 dangling pointers</strong> across all 173 dual-track provisions.
          </p>
        </div>
        <div className="shrink-0 bg-[#FFFEFA] border border-[#006A4E]/40 px-4 py-2.5 font-mono text-xs text-[#00573F] space-y-0.5">
          <div>
            courtInForce: <strong>{data.refsSummary.landing_count}</strong> landing ·{' '}
            <strong>0</strong> dangling
          </div>
          <div>
            gazette: <strong>0</strong> dangling
          </div>
        </div>
      </div>

      {/* Recharts Distribution Plates (restrained single-ink bars — zero rainbow clutter!) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <FolioRule title="Norms by constitutional actor">
          <div className="border border-[#D8D1C4] bg-[#FFFEFA] p-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={actorChart} layout="vertical" margin={{ left: 16, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                <XAxis type="number" tick={{ fill: '#4E4B44', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fill: '#141413', fontSize: 11, fontFamily: 'IBM Plex Sans' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFEFA',
                    borderColor: '#141413',
                    borderRadius: 2,
                    fontSize: 12,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Bar dataKey="count" fill="#006A4E" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </FolioRule>

        <FolioRule title="Norms by deontic modality">
          <div className="border border-[#D8D1C4] bg-[#FFFEFA] p-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kindChart} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                <XAxis type="number" tick={{ fill: '#4E4B44', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  tick={{ fill: '#141413', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFEFA',
                    borderColor: '#141413',
                    borderRadius: 2,
                    fontSize: 12,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Bar dataKey="count" fill="#141413" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </FolioRule>
      </div>

      {/* Filterable 519-Norm Catalogue */}
      <FolioRule
        title="Searchable verbatim norm catalogue"
        right={
          <ArchivalTag tone="ink">
            {filtered.length} / {data.norms.length} norms
          </ArchivalTag>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <select
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            className="border border-[#141413] bg-[#FFFEFA] px-3 py-1.5 text-xs font-mono text-[#141413] rounded-[2px]"
          >
            {actors.map((a) => (
              <option key={a} value={a}>
                {a === 'ALL'
                  ? `All actors (${data.norms.length})`
                  : `${a} (${data.rulesSummary.actor_counts[a]})`}
              </option>
            ))}
          </select>

          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="border border-[#141413] bg-[#FFFEFA] px-3 py-1.5 text-xs font-mono text-[#141413] rounded-[2px]"
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k === 'ALL' ? 'All modalities' : `${k} (${data.rulesSummary.kind_counts[k]})`}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[200px]">
            <Icon
              icon="ph:magnifying-glass"
              className="w-3.5 h-3.5 text-[#726D62] absolute left-2.5 top-1/2 -translate-y-1/2"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search verbatim constitutional text or Article #…"
              className="w-full border border-[#D8D1C4] focus:border-[#141413] bg-[#FFFEFA] pl-8 pr-3 py-1.5 text-xs font-mono text-[#141413] rounded-[2px] focus:outline-none"
            />
          </div>
        </div>

        <div className="border border-[#D8D1C4] bg-[#FFFEFA] overflow-x-auto max-h-[430px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#EFEAE0] z-10">
              <tr className="border-b border-[#141413] font-mono text-[11px] text-[#4E4B44]">
                <th className="py-2.5 px-4 w-20">Art.</th>
                <th className="py-2.5 px-4 w-44">Actor</th>
                <th className="py-2.5 px-4 w-32">Modality</th>
                <th className="py-2.5 px-4">Verbatim constitutional clause</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D1C4]">
              {filtered.slice(0, 160).map((n, i) => (
                <tr key={i} className="hover:bg-[#F7F4EC]">
                  <td className="py-2.5 px-4 font-mono font-bold text-[#141413]">{n.art}</td>
                  <td className="py-2.5 px-4 font-mono text-[#4E4B44]">{n.actor}</td>
                  <td className="py-2.5 px-4">
                    <ArchivalTag tone="muted">{n.kind}</ArchivalTag>
                  </td>
                  <td className="py-2.5 px-4 font-editorial text-[14px] text-[#141413]">
                    {n.quote}&hellip;
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length > 160 && (
            <div className="text-center py-3 font-mono text-xs text-[#726D62] border-t border-[#D8D1C4]">
              Showing first 160 of {filtered.length} matching norms — refine search to filter further.
            </div>
          )}
        </div>
      </FolioRule>
    </div>
  );
}
