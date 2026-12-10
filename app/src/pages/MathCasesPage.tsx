import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Icon } from '@iconify/react';
import { ArchivalTag, FolioHeader, FolioRule, ReaderGuide } from '../components/ui';

function slabTax(inc: number) {
  const s1 = Math.min(Math.max(0, inc - 375000), 300000);
  const s2 = Math.min(Math.max(0, inc - 675000), 400000);
  const s3 = Math.min(Math.max(0, inc - 1075000), 500000);
  const s4 = Math.min(Math.max(0, inc - 1575000), 2000000);
  const s5 = Math.max(0, inc - 3575000);
  return Math.floor((s1 * 10 + s2 * 15 + s3 * 20 + s4 * 25 + s5 * 30) / 100);
}

const PDF_BUGS: Array<{
  page: string;
  art: string;
  scope: 'Body' | 'Footnote';
  kind: string;
  bad: string;
  fix: string;
}> = [
  {
    page: 'p. 4',
    art: 'Art. 7A(3)',
    scope: 'Body',
    kind: 'Substantive / Translation',
    bad: 'Any person alleged to have committed ... shall be sentenced with the highest punishment',
    fix: 'English commands sentencing on allegation (direct Art. 32/35 collision); authoritative Bengali Act 957 reads "দোষী ব্যক্তি" (guilty person), overriding English under Art. 153(3)',
  },
  { page: 'p. 1', art: 'Supra-Preamble', scope: 'Body', kind: 'Spelling', bad: 'the Beneficient, the Merciful', fix: 'Beneficent' },
  { page: 'p. 3', art: 'Art. 6(2)', scope: 'Body', kind: 'Spelling', bad: 'Bangladeshies', fix: 'Bangladeshis' },
  { page: 'p. 3', art: 'Art. 7A(1)(a)', scope: 'Body', kind: 'Grammar', bad: 'any of its article ;', fix: 'any of its articles;' },
  { page: 'p. 7', art: 'Art. 19(3)', scope: 'Body', kind: 'Typography', bad: '(3)The State Shall', fix: '(3) The State shall' },
  { page: 'p. 18', art: 'Art. 50(1)', scope: 'Body', kind: 'Spelling', bad: 'five years form the date', fix: 'five years from the date' },
  { page: 'p. 24', art: 'Art. 59(2)', scope: 'Body', kind: 'Semantic typo', bad: 'Everybody such as is referred', fix: 'Every body such as is referred' },
  { page: 'p. 27', art: 'Art. 66(2)(f)', scope: 'Body', kind: 'Grammar', bad: 'not to be disqualified its holder', fix: 'not to disqualify its holder' },
  { page: 'p. 28', art: 'Art. 67(1)(a)', scope: 'Body', kind: 'Omitted word', bad: '(a) if fails,', fix: '(a) if he fails,' },
  { page: 'p. 31', art: 'Art. 74(2)(b)', scope: 'Body', kind: 'Spelling', bad: '(b) it he becomes', fix: '(b) if he becomes' },
  { page: 'p. 31', art: 'Art. 74(2)(d)', scope: 'Body', kind: 'Spelling', bad: '(d) it he resigns', fix: '(d) if he resigns' },
  { page: 'p. 34', art: 'Art. 78(5)', scope: 'Body', kind: 'Grammar', bad: 'of its committees and member may be determined', fix: 'of its committees and members may be determined (singular member)' },
  { page: 'p. 45', art: 'Art. 99(1)', scope: 'Body', kind: 'Spelling', bad: 'offece of profit', fix: 'office of profit' },
  { page: 'p. 45', art: 'Art. 99(1)', scope: 'Body', kind: 'Spelling', bad: 'Jugde', fix: 'Judge' },
  { page: 'p. 45', art: 'Art. 99(2)', scope: 'Body', kind: 'Spelling', bad: 'rermoval therefrom', fix: 'removal therefrom' },
  { page: 'p. 45', art: 'Art. 102(2)', scope: 'Body', kind: 'Hyphenation', bad: 'in connec-tion with', fix: 'in connection with' },
  { page: 'p. 46', art: 'Art. 102(3)', scope: 'Body', kind: 'Spelling', bad: 'the forgoing clauses', fix: 'the foregoing clauses' },
  { page: 'p. 46', art: 'Art. 102(4)', scope: 'Body', kind: 'Fused word', bad: '(4) Whereon an application made', fix: '(4) Where, on an application made (or Where on)' },
  { page: 'p. 46', art: 'Art. 102(4)', scope: 'Body', kind: 'OCR typo', bad: 'has heen given', fix: 'has been given' },
  { page: 'p. 46', art: 'Art. 102(4)', scope: 'Body', kind: 'Spelling', bad: 'sub-caluse (b)', fix: 'sub-clause (b)' },
  { page: 'p. 61', art: 'Art. 141A(2)(c)', scope: 'Body', kind: 'Punctuation', bad: 'occurs first.].', fix: 'Stray duplicate period split across closing editorial bracket (normalizes to occurs first..)' },
  { page: 'p. 70', art: 'Art. 153(3)', scope: 'Body', kind: 'Wrong word', bad: 'accordance which clause (2)', fix: 'accordance with clause (2)' },
  { page: 'p. 71', art: 'Footnote 9', scope: 'Footnote', kind: 'Footnote typo', bad: 'substituted for the formar article 6', fix: 'former article 6 (pp. 71–75, 106 official footnotes)' },
  { page: 'p. 72', art: 'Footnote 36', scope: 'Footnote', kind: 'Digit-for-letter', bad: '(Act No 29 0f 2018)', fix: '(Act No 29 of 2018) — digit zero 0 instead of letter o' },
  { page: 'p. 73', art: 'Footnote 67', scope: 'Footnote', kind: 'Footnote typo', bad: 'other Election Commissoners if any', fix: 'Election Commissioners (missing i)' },
];

export default function MathCasesPage({
  onOpenLean,
}: {
  onOpenLean?: (filePath: string) => void;
}) {
  const [income, setIncome] = useState(375001);
  const [taxpayerType, setTaxpayerType] = useState<'existing' | 'new'>('existing');
  const [wealth, setWealth] = useState(40000001);
  const [seats, setSeats] = useState(200);
  const [bugFilter, setBugFilter] = useState('');

  const minFloor = taxpayerType === 'existing' ? 5000 : 1000;
  const curTax = income <= 375000 ? 0 : Math.max(minFloor, slabTax(income));
  const curNet = income - curTax;
  const repTax = income <= 375000 ? 0 : Math.min(Math.max(minFloor, slabTax(income)), income - 375000);
  const repNet = income - repTax;
  const isPoorer = curNet < 375000;

  const wealthPct =
    wealth > 500000000 ? 35 : wealth > 200000000 ? 30 : wealth > 100000000 ? 20 : wealth > 40000000 ? 10 : 0;
  const surcharge = Math.floor((1117500 * wealthPct) / 100);

  const taxChartData = useMemo(() => {
    const pts = [];
    for (let x = 370000; x <= 386000; x += 500) {
      const ct = x <= 375000 ? 0 : Math.max(minFloor, slabTax(x));
      const rt = x <= 375000 ? 0 : Math.min(Math.max(minFloor, slabTax(x)), x - 375000);
      pts.push({ income: x, currentNet: x - ct, repairedNet: x - rt });
      if (x === 375000) {
        const x1 = 375001;
        pts.push({
          income: x1,
          currentNet: x1 - Math.max(minFloor, slabTax(x1)),
          repairedNet: x1 - Math.min(Math.max(minFloor, slabTax(x1)), 1),
        });
      }
    }
    return pts;
  }, [minFloor]);

  const womenSeats = Math.floor((seats * 50) / 300);
  const totalSeats = seats + womenSeats;
  const passes142 = totalSeats * 3 >= 700;

  const filteredBugs = PDF_BUGS.filter(
    (b) =>
      !bugFilter ||
      b.art.toLowerCase().includes(bugFilter.toLowerCase()) ||
      b.bad.toLowerCase().includes(bugFilter.toLowerCase()) ||
      b.kind.toLowerCase().includes(bugFilter.toLowerCase())
  );

  return (
    <div className="space-y-9">
      <FolioHeader
        folioNumber="06"
        sectionLabel="Cases/*.lean · Arithmetic, Bilingual Art. 153(3) & Verbatim PDF Proofs"
        title="Seven mathematical legal cases & 25 verbatim PDF bugs"
        summary="Interactive mathematical instruments backed by Lean 4 arithmetic theorems — from Finance Ordinance 2025’s 500,000% & 11,175,000% tax cliffs to Article 65/142’s 233/350 supermajority trap and all 25 verbatim defects (22 enacted body + 3 footnotes, zero normalization artifacts) verified directly against the 10 December 2026 PDF."
      />

      <ReaderGuide
        title="Why mathematical bugs in law hurt real citizens"
        leanFile="StateMachineBD/Cases/BangladeshTaxCliff.lean"
        onOpenLean={onOpenLean}
      >
        On the left chart, notice the sharp <strong>red cliff drop</strong> at Tk 3,75,001:
        Bangladesh&apos;s Finance Ordinance 2025 expanded the flat <strong>Tk 5,000 minimum tax
        nationwide</strong> (regardless of location) for existing individual taxpayers — and set a
        flat <strong>Tk 1,000 minimum tax</strong> for new taxpayers — with zero marginal relief.
        Earning 1 Taka above Tk 3,75,000 cuts take-home pay by Tk 4,999 (existing, across 4,999
        consecutive incomes) or Tk 999 (new taxpayer, across 999 incomes). Our green curve proves a
        1-line monotonic formula that fixes it permanently. On the right, drag seats between{' '}
        <strong>200</strong> and <strong>201</strong> to see why winning a literal 2/3 of elected
        seats (200/300) still fails to amend the Constitution!
      </ReaderGuide>

      {/* Row 1: Two Interactive Analytical Plates */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Case 6: Tax Cliff */}
        <FolioRule
          title="Case 6 — Bangladesh tax cliffs (Finance Ord. 2025)"
          right={<ArchivalTag tone="red">500,000% &amp; 11,175,000%</ArchivalTag>}
        >
          <div className="border border-[#141413] bg-[#FFFEFA] p-4 space-y-4">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={taxChartData} margin={{ top: 10, right: 16, left: 6, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                  <XAxis
                    dataKey="income"
                    tick={{ fill: '#4E4B44', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }}
                    tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    domain={[368000, 386000]}
                    tick={{ fill: '#4E4B44', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }}
                    tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFEFA',
                      borderColor: '#141413',
                      borderRadius: 2,
                      fontSize: 12,
                      fontFamily: 'IBM Plex Mono',
                    }}
                    formatter={(v: unknown, name: unknown) => [
                      `Tk ${Number(v).toLocaleString()}`,
                      name === 'currentNet' ? 'Current law net' : 'Lean monotonic repair',
                    ]}
                    labelFormatter={(l: unknown) => `Gross income: Tk ${Number(l).toLocaleString()}`}
                  />
                  <ReferenceLine x={375000} stroke="#8C4F0E" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="repairedNet"
                    stroke="#006A4E"
                    strokeWidth={2.2}
                    dot={false}
                  />
                  <Line
                    type="linear"
                    dataKey="currentNet"
                    stroke="#B91C1C"
                    strokeWidth={2.2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#D8D1C4]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="inline-flex border border-[#141413] bg-[#FFFEFA] rounded-[2px] overflow-hidden">
                  <button
                    onClick={() => setTaxpayerType('existing')}
                    className={`px-2.5 py-1 text-[11px] cursor-pointer ${
                      taxpayerType === 'existing'
                        ? 'bg-[#141413] text-[#FFFEFA] font-semibold'
                        : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    Existing (Tk 5,000 nationwide)
                  </button>
                  <button
                    onClick={() => setTaxpayerType('new')}
                    className={`px-2.5 py-1 text-[11px] cursor-pointer ${
                      taxpayerType === 'new'
                        ? 'bg-[#141413] text-[#FFFEFA] font-semibold'
                        : 'text-[#4E4B44] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    New taxpayer (Tk 1,000)
                  </button>
                </div>
                <ArchivalTag tone={isPoorer ? 'red' : 'ink'}>
                  Tk {income.toLocaleString()}
                </ArchivalTag>
              </div>
              <input
                type="range"
                min={370000}
                max={390000}
                value={income}
                onChange={(e) => setIncome(Number(e.target.value))}
                className="w-full"
              />
              <div className="grid grid-cols-2 border border-[#D8D1C4] divide-x divide-[#D8D1C4]">
                <div className={`p-3 ${isPoorer ? 'bg-[#FBEAEA]' : 'bg-[#F7F4EC]'}`}>
                  <div className={`font-mono text-lg font-bold ${isPoorer ? 'text-[#991B1B]' : 'text-[#141413]'}`}>
                    Tk {curNet.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono text-[#4E4B44]">
                    Current net (tax Tk {curTax.toLocaleString()})
                  </div>
                </div>
                <div className="p-3 bg-[#E6F3EE]">
                  <div className="font-mono text-lg font-bold text-[#00573F]">
                    Tk {repNet.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono text-[#00573F]">
                    Repaired net (tax Tk {repTax.toLocaleString()})
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D8D1C4] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#4E4B44]">Wealth surcharge cliff (base tax Tk 11,17,500):</span>
                <ArchivalTag tone={wealthPct > 0 ? 'ochre' : 'green'}>
                  Tk {wealth.toLocaleString()} → {wealthPct}% (+Tk {surcharge.toLocaleString()})
                </ArchivalTag>
              </div>
              <input
                type="range"
                min={39999990}
                max={40000015}
                value={wealth}
                onChange={(e) => setWealth(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </FolioRule>

        {/* Case 2: 233/350 Supermajority Trap */}
        <FolioRule
          title="Case 2 — The 233 / 350 supermajority trap"
          right={<ArchivalTag tone="ink">Art. 65(3) + Art. 142</ArchivalTag>}
        >
          <div className="border border-[#141413] bg-[#FFFEFA] p-5 space-y-5 h-full flex flex-col justify-between">
            <div className="space-y-4">
              <p className="font-editorial text-[15px] text-[#4E4B44] leading-relaxed">
                Winning <strong className="text-[#141413]">200 / 300</strong> directly elected seats
                (<code>66.67%</code>) allocates only <code>floor(200 × 50 / 300) = 33</code> reserved
                women&apos;s seats — totaling <strong className="text-[#991B1B]">233 / 350 (66.57%)</strong>,
                failing Art. 142&apos;s two-thirds threshold by exactly one-third of a seat (<code>699 &lt; 700</code>).
              </p>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-[#4E4B44]">Directly elected seats won:</span>
                  <ArchivalTag tone={passes142 ? 'green' : 'red'}>
                    {seats} / 300 ({((seats / 300) * 100).toFixed(2)}%)
                  </ArchivalTag>
                </div>
                <input
                  type="range"
                  min={140}
                  max={260}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setSeats(200)}
                    className="border border-[#B91C1C] bg-[#FBEAEA] text-[#991B1B] px-2.5 py-1 text-xs font-mono font-semibold rounded-[2px] cursor-pointer"
                  >
                    Set 200 (fails: 233/350)
                  </button>
                  <button
                    onClick={() => setSeats(201)}
                    className="border border-[#006A4E] bg-[#E6F3EE] text-[#00573F] px-2.5 py-1 text-xs font-mono font-semibold rounded-[2px] cursor-pointer"
                  >
                    Set 201 (passes: 234/350)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="relative h-7 w-full bg-[#EFEAE0] border border-[#141413]">
                  <div
                    style={{ width: `${(totalSeats / 350) * 100}%` }}
                    className={`h-full transition-all duration-150 ${
                      passes142 ? 'bg-[#006A4E]' : 'bg-[#B91C1C]'
                    }`}
                  />
                  <div
                    style={{ left: '66.666%' }}
                    className="absolute top-0 bottom-0 w-[2px] bg-[#141413]"
                    title="2/3 threshold (233.33 / 350)"
                  />
                </div>
                <div className="flex justify-between font-mono text-xs">
                  <span className={passes142 ? 'text-[#00573F] font-bold' : 'text-[#991B1B] font-bold'}>
                    {totalSeats} / 350 ({((totalSeats / 350) * 100).toFixed(2)}%) —{' '}
                    {passes142 ? 'Passes Art. 142' : 'Fails Art. 142'}
                  </span>
                  <span className="text-[#4E4B44]">
                    3 × {totalSeats} = {3 * totalSeats} {passes142 ? '≥' : '<'} 700
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#EFEAE0] border border-[#D8D1C4] p-3 font-mono text-[11px] text-[#141413]">
              <div className="text-[10px] text-[#726D62] mb-1">Cases/SupermajorityTrap.lean</div>
              <div>theorem supermajority_iff (m : Nat) (hm : m ≤ 300) :</div>
              <div className="pl-4">3 * (m + (m * 50) / 300) ≥ 2 * 350 ↔ 201 ≤ m</div>
            </div>
          </div>
        </FolioRule>
      </div>

      {/* Cases 1, 3, 4, 5 Ruled Index */}
      <FolioRule title="Additional formal legal proofs (Cases 1, 3, 4, and 5)">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 border border-[#D8D1C4] bg-[#FFFEFA] divide-y md:divide-y-0 md:divide-x divide-[#D8D1C4]">
          {[
            { num: 'Case 1', file: 'BasicStructureParadox.lean', title: 'Basic Structure paradox', body: 'Proves Gödel fixed-point doctrine_survives_iff and verbatim mutual-override deadlock between Art. 7B and Art. 142.' },
            { num: 'Case 3', file: 'OneVoteAct.lean', title: 'One-Vote Act & Art. 75(2)', body: 'Proves 1 single Aye vote (60 present, 59 abstaining) enacts binding law, even if unentitled persons vote.' },
            { num: 'Case 4', file: 'EmergencyClockReset.lean', title: 'Unbounded emergency reset', body: 'Proves Art. 141A lacks any cooldown across all byte offsets (unlike Art. 93(1)(iii)) and unbounded 119·k induction.' },
            { num: 'Case 5', file: 'WomenSeatsSunset.lean', title: '10-year sunset → 72 years', body: 'Every-day temporal proofs of Art. 65(3) from 1972 (15 seats, 10y) through 2018 (50 seats, 25y to 2044).' },
          ].map((c) => (
            <div key={c.num} className="p-4 flex flex-col justify-between">
              <div>
                <div className="font-mono text-[11px] text-[#726D62]">{c.num} · {c.file}</div>
                <h3 className="font-editorial text-base font-semibold text-[#141413] mt-1">{c.title}</h3>
                <p className="text-xs text-[#4E4B44] mt-1.5 leading-relaxed">{c.body}</p>
              </div>
            </div>
          ))}
        </div>
      </FolioRule>

      {/* Case 7: Bilingual Art. 153(3) Plate + All 25 Verbatim Official PDF Bugs */}
      <FolioRule
        title="Case 7 — All 25 verbatim PDF bugs (22 body + 3 footnotes) & Art. 153(3) Bengali check"
        right={
          <div className="relative">
            <Icon
              icon="ph:magnifying-glass"
              className="w-3.5 h-3.5 text-[#726D62] absolute left-2.5 top-1/2 -translate-y-1/2"
            />
            <input
              value={bugFilter}
              onChange={(e) => setBugFilter(e.target.value)}
              placeholder="Filter article, footnote, typo…"
              className="border border-[#D8D1C4] focus:border-[#141413] bg-[#FFFEFA] pl-8 pr-3 py-1.5 text-xs font-mono text-[#141413] w-56 rounded-[2px] focus:outline-none"
            />
          </div>
        }
      >
        <div className="mb-4 border border-[#006A4E] bg-[#E6F3EE] p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wide text-[#00573F]">
              Article 153(3) Bilingual Cross-Check · Official Bengali Act 957
            </div>
            <div className="font-editorial text-[14.5px] text-[#141413] leading-relaxed">
              &ldquo;(৩) এই অনুচ্ছেদে বর্ণিত অপরাধে{' '}
              <strong className="text-[#00573F] underline">দোষী ব্যক্তি</strong> প্রচলিত আইনে
              অন্যান্য অপরাধের জন্য নির্ধারিত দণ্ডের মধ্যে সর্বোচ্চ দণ্ডে দণ্ডিত হইবে।&rdquo;
            </div>
            <div className="font-mono text-[10.5px] text-[#4E4B44]">
              Source: <code>bdlaws.minlaw.gov.bd/act-details-957.html</code> · SHA-256{' '}
              <code>effda078…</code>
            </div>
          </div>
          <div className="space-y-1 text-[#00573F] leading-relaxed">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wide">
              Lean 4 Theorem: art7A_3_bengali_says_guilty_not_alleged
            </div>
            <p>
              Authoritative Bengali Art. 7A(3) literally reads{' '}
              <strong>&ldquo;দোষী ব্যক্তি&rdquo;</strong> (<em>guilty / convicted person</em>) and
              does <strong>not</strong> contain <code>অভিযুক্ত</code> (<em>alleged</em>). Under
              Article 153(3) (<em>&ldquo;the Bengali text shall prevail&rdquo;</em>), the English
              PDF&apos;s <em>&ldquo;alleged&rdquo;</em> phrase is a severe translation defect
              legally superseded by Bengali — independently of the HCD striking down Arts. 7A–7B.
            </p>
          </div>
        </div>

        <div className="border border-[#D8D1C4] bg-[#FFFEFA] overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#EFEAE0] z-10">
              <tr className="border-b border-[#141413] font-mono text-[11px] text-[#4E4B44]">
                <th className="py-2.5 px-4">PDF page</th>
                <th className="py-2.5 px-4">Provision</th>
                <th className="py-2.5 px-4">Class</th>
                <th className="py-2.5 px-4">Verbatim raw PDF text</th>
                <th className="py-2.5 px-4">Expected / legal impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D1C4]">
              {filteredBugs.map((b, i) => (
                <tr key={i} className="hover:bg-[#F7F4EC]">
                  <td className="py-2.5 px-4 font-mono text-[#726D62] whitespace-nowrap">{b.page}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#141413] whitespace-nowrap">
                    {b.art}
                  </td>
                  <td className="py-2.5 px-4">
                    <ArchivalTag
                      tone={
                        b.kind.startsWith('Substantive')
                          ? 'red'
                          : b.scope === 'Footnote'
                            ? 'muted'
                            : 'ochre'
                      }
                    >
                      {b.kind}
                    </ArchivalTag>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#991B1B]">&ldquo;{b.bad}&rdquo;</td>
                  <td className="py-2.5 px-4 text-[#4E4B44]">{b.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2.5 font-mono text-[11px] text-[#726D62]">
          Zero normalization artifacts: raw PDF p. 31 prints Art. 73A(2) as{' '}
          <code>&ldquo;Prime Minister, [* * *], Minister of State&rdquo;</code> (bracketed 12th
          Amendment omission marker), which is normalized cleanly and excluded from the bug count.
        </p>
      </FolioRule>
    </div>
  );
}
