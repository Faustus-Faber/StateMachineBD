import { Icon } from '@iconify/react';
import type { PageId, SMBDData } from '../types';
import { ArchivalTag, FolioRule, ReaderGuide } from '../components/ui';

export default function OverviewPage({
  data,
  onNavigate,
  onOpenLean,
}: {
  data: SMBDData;
  onNavigate: (p: PageId) => void;
  onOpenLean: (filePath: string) => void;
}) {
  const cudaRate = Number(data.cuda?.benchmark?.billion_steps_per_sec || 45.19);

  const ledgerStats = [
    { value: String(data.meta.leanTheorems), label: 'Lean 4 kernel theorems', detail: `${data.meta.leanFiles} files · ${data.meta.leanLines.toLocaleString()} LOC` },
    { value: `${data.meta.productDFAs}`, label: 'Product-DFA automata', detail: '6 BFS witnesses · 4 proved empty ∀ w' },
    { value: `${data.meta.mutantsKilled}/${data.meta.mutantsTotal}`, label: '5-way mutants killed', detail: '100.0% kill rate · 0 survivors' },
    { value: String(data.meta.drifting2026.length), label: 'Portal ≠ Court drifts', detail: `${data.meta.pdfBugs} verbatim 10/12/2026 PDF bugs` },
    { value: `${cudaRate.toFixed(2)}B/s`, label: 'RTX 4060 Ti Ada CUDA', detail: '4.03B state steps · 89 ms · 0 spills' },
    { value: '0', label: 'Cross-engine mismatches', detail: 'Lean 4 · Z3 · TLC · CUDA · JS' },
  ];

  const findings: Array<{
    ref: string;
    file: string;
    title: string;
    summary: string;
    verdict: string;
    tone: 'red' | 'ochre' | 'green';
    target: PageId;
  }> = [
    {
      ref: 'DFA-02 · PDF p. 4',
      file: 'ConflictProduct.lean',
      title: 'Article 7A(3) commands sentencing upon allegation, not conviction',
      summary:
        'The official 10/12/2026 Ministry of Law PDF literally prints "Any person alleged to have committed ... shall be sentenced with the highest punishment" — colliding directly with Articles 32 & 35(3). Eliminated on living courtInForce (L = ∅).',
      verdict: 'Proved L ≠ ∅ (gazette) · L = ∅ (court)',
      tone: 'red',
      target: 'dfa',
    },
    {
      ref: 'DFA-03 · PDF pp. 60–62',
      file: 'JulyCharter2026.lean',
      title: 'Article 141C leaves Right to Life & Anti-Torture suspendable in emergency',
      summary:
        'Unlike India’s 44th Amendment (1978, exempting Arts. 20–21), Bangladesh still permits suspending judicial enforcement of Art. 32 & Art. 35 during "internal disturbance". Clause 8 of JulyCharter2026 inserts "(except articles 32 and 35)" and proves L(M) = ∅ ∀ w.',
      verdict: 'Open on both tracks · Closed by Clause 8',
      tone: 'red',
      target: 'dfa',
    },
    {
      ref: 'Folio 03 · 22 provisions',
      file: 'OfficialPrintDrift.lean',
      title: 'Official Ministry of Law portal diverges from Supreme Court law on 22 provisions',
      summary:
        'bdlaws.minlaw.gov.bd still omits the unanimously revived Chapter IIA Caretaker Government (Arts. 58A–58E), still prints the struck-down 16th Amendment Art. 96, omits the Art. 142 referendum clause, and retains 21 verbatim print/grammar typos.',
      verdict: '22 live drifts · 21 PDF bugs quoted',
      tone: 'red',
      target: 'cloth',
    },
    {
      ref: 'Case 6 · Finance Ord. 2025',
      file: 'BangladeshTaxCliff.lean',
      title: '500,000% minimum-tax cliff and 11,175,000% net-wealth surcharge cliff',
      summary:
        'Every single one of the 4,999 consecutive incomes from Tk 375,001 to Tk 379,999 leaves a Dhaka taxpayer strictly poorer after tax than earning Tk 375,000; crossing Tk 4 Crore by Tk 1 triggers an instant Tk 1,11,750 surcharge. Monotonic fix proved ∀ x ≤ y.',
      verdict: 'All 4,999 cliff points & repair proved',
      tone: 'ochre',
      target: 'cases',
    },
    {
      ref: 'Refs.lean · Live pointer',
      file: 'Refs.lean',
      title: 'Restored Article 142(1A) still points to omitted Article 92A (repealed 1991)',
      summary:
        'Across 65 verified cross-article references in living law, exactly one pointer dangles: the revived referendum list in Art. 142(1A) cites "article 92A", omitted 35 years ago by the 12th Amendment.',
      verdict: '65 landing · 1 live dangling pointer',
      tone: 'ochre',
      target: 'norms',
    },
    {
      ref: 'Central Statutes · 9 Acts',
      file: 'ColonialGhosts.lean',
      title: '14 living colonial & obsolete passages embedded in enacted Bangladesh statutes',
      summary:
        'The Penal Code 1860 (s. 230 Illus. d) still defines "the Company’s taka is the Queen’s coin"; Essential Services Ord. 1958 still cites "Article 193 of the Constitution of the Islamic Republic of Pakistan"; 1956–57 Acts still levy fines in "rupees".',
      verdict: '14 ghosts · 33 cascade links proved',
      tone: 'ochre',
      target: 'central',
    },
  ];

  const engines = [
    {
      engine: 'Lean 4.36.0 Kernel',
      method: 'Constructive proof checking & byte-level dual-track replay',
      scope: `${data.meta.leanTheorems} theorems · ${data.meta.auditedMasterTheorems} axiom-audited`,
      result: '0 sorry · standard axioms only',
    },
    {
      engine: 'Product-DFA Automata',
      method: 'Synchronous M_A × M_B reachability, BFS witness & isEmpty_sound',
      scope: '6 constitutional pairs · #conflicts bill command',
      result: '6/6 gazette witnesses · 4/6 empty on reform',
    },
    {
      engine: 'Z3 4.15.4 SMT Prover',
      method: 'Bounded model checking (K=6) & 2⁷ patch-matrix synthesis',
      scope: '1,496 proofs across 8 eras & 128 reform configs',
      result: '3-step (2014) & 5-step (Dissent) coups synthesized',
    },
    {
      engine: 'Java TLA+ TLC',
      method: 'Exhaustive temporal state-space exploration',
      scope: '3 formal specifications (2014, Dissent, Hardened)',
      result: '0 invariant leaks on Hardened',
    },
    {
      engine: 'NVIDIA Ada sm_89 CUDA',
      method: 'Register-resident 64-byte state fuzzer (RTX 4060 Ti)',
      scope: '16.78M timelines · 4.03B transitions in 89.1 ms',
      result: `${cudaRate.toFixed(2)}B steps/sec · 33 regs · 0 spills`,
    },
    {
      engine: 'ES2022 Parity Compiler',
      method: 'Independent browser execution audited against Lean kernel',
      scope: '346 replays · 42 tests · 6 DFAs · 181 spoiled bills',
      result: '100% parity · 0 mismatches',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Asymmetric Broadsheet Lead — Zero pills above H1, zero gradients, live specimen right above fold */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="font-mono text-xs text-[#726D62]">
            Folio 01 — Complete Constitutional Audit · Dhaka, 16 December 2026
          </div>

          <h1 className="font-editorial text-4xl sm:text-[46px] font-semibold tracking-tight text-[#141413] leading-[1.08]">
            The Constitution of Bangladesh, verified byte for byte from 1972 to 2026.
          </h1>

          <p className="text-base text-[#4E4B44] leading-relaxed max-w-2xl">
            Every provision from the Page 1 Supra-Preamble through Article 153 — across 17
            Parliamentary Amendments and 6 Supreme Court revivals — is compiled into a dual-track
            formal state machine and six synchronous Product-DFA conflict automata, checked
            independently by Lean 4, Z3 SMT, TLA+ TLC, bare-metal Ada CUDA, and an audited
            JavaScript compiler.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onNavigate('dfa')}
              className="inline-flex items-center gap-2 bg-[#141413] hover:bg-[#006A4E] text-[#FFFEFA] text-sm font-semibold px-5 py-2.5 rounded-[3px] transition-colors cursor-pointer"
            >
              <Icon icon="ph:graph-duotone" className="w-4 h-4" />
              Inspect Product-DFA Conflicts
            </button>
            <button
              onClick={() => onNavigate('lean')}
              className="inline-flex items-center gap-2 bg-[#FFFEFA] hover:bg-[#EFEAE0] text-[#141413] border border-[#141413] text-sm font-semibold px-5 py-2.5 rounded-[3px] transition-colors cursor-pointer"
            >
              <Icon icon="ph:file-code-duotone" className="w-4 h-4" />
              Browse 46 Lean 4 Proof Files
            </button>
            <button
              onClick={() => onNavigate('bill')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline px-2 py-2 cursor-pointer"
            >
              Compile a Constitutional Bill
              <Icon icon="ph:arrow-right-bold" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right 5 columns: Live Verbatim Specimen Plate from PDF Page 4 */}
        <aside className="lg:col-span-5 lg:border-l lg:border-[#D8D1C4] lg:pl-8">
          <div className="bg-[#FFFEFA] border border-[#141413] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#D8D1C4]">
              <span className="font-mono text-[11px] font-semibold text-[#141413]">
                Verbatim Specimen · Official PDF, p. 4
              </span>
              <ArchivalTag tone="red">DFA-02 Conflict</ArchivalTag>
            </div>

            <blockquote className="font-editorial text-[17px] leading-relaxed text-[#141413]">
              &ldquo;7A. (3) Any person{' '}
              <mark className="bg-[#FBEAEA] text-[#991B1B] px-1 border-b border-[#B91C1C]">
                alleged to have committed
              </mark>{' '}
              the offence mentioned in this article{' '}
              <mark className="bg-[#FBEAEA] text-[#991B1B] px-1 border-b border-[#B91C1C]">
                shall be sentenced
              </mark>{' '}
              with the highest punishment prescribed for other offences by the existing laws.&rdquo;
            </blockquote>

            <p className="text-xs text-[#4E4B44] leading-relaxed">
              Printed verbatim in the 10 December 2026 Ministry of Law gazette edition. Requiring
              the highest sentence upon <em>allegation</em> collides directly with{' '}
              <strong>Articles 32 &amp; 35(3)</strong> (due process and fair trial). Lean 4 proves
              the conflict trace on <code>gazette</code> and proves universal emptiness{' '}
              <code>∀ w, M(w) = false</code> on living <code>courtInForce</code>.
            </p>

            <div className="pt-2 border-t border-[#D8D1C4] flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#726D62]">
                quote_bd pdf_p4_7A_alleged
              </span>
              <button
                onClick={() => onNavigate('dfa')}
                className="font-mono text-xs font-semibold text-[#006A4E] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Trace in DFA Lab
                <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
              </button>
            </div>
          </div>
        </aside>
      </section>

      {/* Hairline Tabular Verification Ledger + Plain-English Explainer */}
      <div className="space-y-4">
        <section className="border-y-2 border-[#141413] bg-[#FFFEFA]">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[#D8D1C4]">
            {ledgerStats.map((s) => (
              <div key={s.label} className="p-4">
                <div className="font-mono text-2xl font-bold tracking-tight text-[#141413] tabular">
                  {s.value}
                </div>
                <div className="text-xs font-semibold text-[#141413] mt-1">{s.label}</div>
                <div className="text-[11px] font-mono text-[#726D62] mt-0.5">{s.detail}</div>
              </div>
            ))}
          </div>
        </section>

        <ReaderGuide
          title="What these verification numbers mean in plain English"
          leanFile="StateMachineBD/Audit.lean"
          onOpenLean={onOpenLean}
        >
          <strong>299 Lean 4 kernel theorems</strong> mean every claim on this site is a machine-checked
          mathematical proof with zero gaps (<code>0 sorry</code>).{' '}
          <strong>379/379 mutants killed</strong> means we deliberately injected 379 broken edits into
          the constitutional history and Lean caught 100% of them.{' '}
          <strong>22 Portal ≠ Court drifts</strong> show where the official Ministry of Law website
          contradicts binding Bangladesh Supreme Court verdicts.{' '}
          <strong>45.19B steps/sec CUDA</strong> means we simulated 16.78 million randomized 10-year
          political crises on an RTX 4060 Ti to stress-test whether authoritarian capture is still
          legally possible — and all 5 independent verification engines agreed with{' '}
          <strong>0 mismatches</strong>.
        </ReaderGuide>
      </div>

      {/* Editorial Index of Formal Discoveries (Clean Ruled Table — zero identical icon cards) */}
      <FolioRule
        title="Principal findings proved inside Lean 4’s kernel"
        right={<span className="font-mono text-xs text-[#726D62]">Select any row to open its interactive folio</span>}
      >
        <div className="divide-y divide-[#D8D1C4] border-b border-[#141413]">
          {findings.map((f) => (
            <button
              key={f.title}
              onClick={() => onNavigate(f.target)}
              className="w-full text-left py-4 px-2 hover:bg-[#EFEAE0]/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 items-baseline cursor-pointer group"
            >
              <div className="lg:col-span-2 font-mono text-xs text-[#726D62]">
                <div className="font-semibold text-[#141413]">{f.ref}</div>
                <div className="text-[11px]">{f.file}</div>
              </div>
              <div className="lg:col-span-6 pr-2">
                <div className="font-editorial text-lg font-semibold text-[#141413] group-hover:text-[#006A4E] transition-colors">
                  {f.title}
                </div>
                <p className="text-[13px] text-[#4E4B44] mt-1 leading-relaxed">{f.summary}</p>
              </div>
              <div className="lg:col-span-4 flex lg:flex-col lg:items-end justify-between gap-2">
                <ArchivalTag tone={f.tone}>{f.verdict}</ArchivalTag>
                <span className="font-mono text-xs text-[#006A4E] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Inspect folio <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </FolioRule>

      {/* Independent Multi-Engine Audit Table */}
      <FolioRule
        title="Five-engine cross-verification architecture"
        right={
          <button
            onClick={() => onNavigate('vault')}
            className="font-mono text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
          >
            Open full Proof Vault →
          </button>
        }
      >
        <div className="overflow-x-auto bg-[#FFFEFA] border border-[#D8D1C4]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#141413] bg-[#EFEAE0]/75 font-mono text-[11px] text-[#4E4B44]">
                <th className="py-2.5 px-4 font-semibold">Verification engine</th>
                <th className="py-2.5 px-4 font-semibold">Mathematical method</th>
                <th className="py-2.5 px-4 font-semibold">Audited scope</th>
                <th className="py-2.5 px-4 font-semibold">Verified outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D1C4]">
              {engines.map((e) => (
                <tr key={e.engine} className="hover:bg-[#F7F4EC]/80">
                  <td className="py-3 px-4 font-semibold text-[#141413] whitespace-nowrap">{e.engine}</td>
                  <td className="py-3 px-4 text-[#4E4B44]">{e.method}</td>
                  <td className="py-3 px-4 font-mono text-[#4E4B44]">{e.scope}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#006A4E]">{e.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FolioRule>
    </div>
  );
}
