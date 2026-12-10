import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '@iconify/react';
import type { PageId, SMBDData } from './types';
import OverviewPage from './pages/OverviewPage';
import ProductDFALab from './pages/ProductDFALab';
import DualTrackClothPage from './pages/DualTrackClothPage';
import BillIdePage from './pages/BillIdePage';
import LeanCodePage from './pages/LeanCodePage';
import MathCasesPage from './pages/MathCasesPage';
import CentralStatutesPage from './pages/CentralStatutesPage';
import NormsRefsPage from './pages/NormsRefsPage';
import ProofVaultPage from './pages/ProofVaultPage';

const NAV_ITEMS: Array<{
  id: PageId;
  key: string;
  label: string;
  icon: string;
}> = [
  { id: 'overview', key: '1', label: 'Index', icon: 'ph:newspaper-duotone' },
  { id: 'dfa', key: '2', label: 'DFA Lab', icon: 'ph:graph-duotone' },
  { id: 'cloth', key: '3', label: 'Dual-Track Cloth', icon: 'ph:git-diff-duotone' },
  { id: 'bill', key: '4', label: 'Bill IDE', icon: 'ph:code-block-duotone' },
  { id: 'lean', key: '5', label: 'Lean 4 Code', icon: 'ph:file-code-duotone' },
  { id: 'cases', key: '6', label: 'Math Cases', icon: 'ph:scales-duotone' },
  { id: 'central', key: '7', label: 'Statutes', icon: 'ph:books-duotone' },
  { id: 'norms', key: '8', label: 'Deontic Norms', icon: 'ph:list-magnifying-glass-duotone' },
  { id: 'vault', key: '9', label: 'Proof Vault', icon: 'ph:seal-check-duotone' },
];

export default function App() {
  const [data, setData] = useState<SMBDData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<PageId>('overview');
  const [leanTargetFile, setLeanTargetFile] = useState<string | null>(null);

  const openLeanFile = (filePath: string) => {
    setLeanTargetFile(filePath);
    setPage('lean');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    fetch('/v2_data.json?v=2.3.0', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load v2_data.json (${r.status})`);
        return r.json() as Promise<SMBDData>;
      })
      .then(setData)
      .catch((e: unknown) => setError(String(e)));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const item = NAV_ITEMS.find((n) => n.key === e.key);
      if (item) setPage(item.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-[#F7F4EC] flex items-center justify-center p-6">
        <div className="border-t-2 border-[#B91C1C] bg-[#FFFEFA] border border-[#D8D1C4] p-6 max-w-md space-y-2">
          <h1 className="font-editorial text-xl font-semibold text-[#141413]">
            Corpus load error
          </h1>
          <p className="text-xs font-mono text-[#B91C1C]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F7F4EC] flex flex-col items-center justify-center gap-3">
        <div className="h-5 w-5 border-2 border-[#D8D1C4] border-t-[#141413] rounded-full animate-spin" />
        <div className="font-mono text-xs text-[#4E4B44]">
          Loading 173 dual-track constitutional provisions and 6 Product DFAs…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#141413] flex flex-col">
      {/* Top Dateline Ribbon */}
      <div className="border-b border-[#D8D1C4] bg-[#EFEAE0]/70">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#4E4B44]">
          <span>
            People&apos;s Republic of Bangladesh · Constitutional Monograph (16 Dec 1972 – 16 Dec 2026)
          </span>
          <span className="flex items-center gap-3 flex-wrap">
            <span>Lean 4.36.0 · {data.meta.leanTheorems} kernel theorems</span>
            <span className="text-[#006A4E] font-semibold">0 sorry · 0 native_decide · 0 mismatches</span>
            <a
              href="https://github.com/Faustus-Faber"
              target="_blank"
              rel="noreferrer"
              className="text-[#141413] hover:text-[#006A4E] underline underline-offset-2"
            >
              Developed by Farhan Zarif (@Faustus-Faber)
            </a>
          </span>
        </div>
      </div>

      {/* Editorial 2-Tier Broadsheet Masthead (all 9 tabs cleanly visible with 0 overflow) */}
      <header className="sticky top-0 z-30 bg-[#F7F4EC]/98 border-b-2 border-[#141413]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-[#D8D1C4]">
            <button
              onClick={() => setPage('overview')}
              className="flex items-center gap-3 text-left cursor-pointer shrink-0"
            >
              <img
                src="/logo-mark.png"
                alt="StateMachineBD Seal"
                className="h-8 w-8 object-cover shrink-0 border border-[#141413]/20"
              />
              <div className="flex items-baseline gap-3">
                <span className="font-editorial text-2xl font-bold tracking-tight leading-none text-[#141413]">
                  StateMachine<span className="text-[#006A4E]">BD</span>
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-[#726D62]">
                  Formal Verification &amp; Product-DFA Edition v{data.meta.version}
                </span>
              </div>
            </button>
            <div className="font-mono text-[11px] text-[#4E4B44] hidden md:flex items-center gap-3">
              <span>{data.meta.mutantsKilled}/{data.meta.mutantsTotal} mutants killed</span>
              <span className="text-[#D8D1C4]">|</span>
              <a
                href="https://github.com/Faustus-Faber/StateMachineBD"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#141413] hover:text-[#006A4E] font-semibold"
              >
                <Icon icon="ph:github-logo-duotone" className="w-3.5 h-3.5" />
                GitHub Repo ↗
              </a>
              <span className="text-[#D8D1C4]">|</span>
              <span>Keys 1–9</span>
            </div>
          </div>

          <nav
            className="flex items-center justify-between gap-0.5 overflow-x-auto -mb-[2px]"
            aria-label="Primary"
          >
            {NAV_ITEMS.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  className={`relative shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[#141413] font-semibold'
                      : 'text-[#4E4B44] hover:text-[#141413]'
                  }`}
                >
                  <Icon
                    icon={item.icon}
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#006A4E]' : 'text-[#726D62]'}`}
                  />
                  <span className="whitespace-nowrap">
                    {item.id === 'norms' ? `${data.meta.deonticNorms} Norms` : item.label}
                  </span>
                  <span className="hidden xl:inline font-mono text-[10px] text-[#726D62] ml-0.5">
                    {item.key}
                  </span>
                  {active && (
                    <motion.span
                      layoutId="masthead-underline"
                      transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                      className="absolute left-0 right-0 bottom-0 h-[3px] bg-[#006A4E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Broadsheet Canvas — symmetric enter/exit path per apple-design #7 */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
          >
            {page === 'overview' && (
              <OverviewPage data={data} onNavigate={setPage} onOpenLean={openLeanFile} />
            )}
            {page === 'dfa' && <ProductDFALab data={data} onOpenLean={openLeanFile} />}
            {page === 'cloth' && <DualTrackClothPage data={data} onOpenLean={openLeanFile} />}
            {page === 'bill' && <BillIdePage data={data} onOpenLean={openLeanFile} />}
            {page === 'lean' && <LeanCodePage initialFile={leanTargetFile} />}
            {page === 'cases' && <MathCasesPage onOpenLean={openLeanFile} />}
            {page === 'central' && <CentralStatutesPage data={data} onOpenLean={openLeanFile} />}
            {page === 'norms' && <NormsRefsPage data={data} onOpenLean={openLeanFile} />}
            {page === 'vault' && <ProofVaultPage data={data} onOpenLean={openLeanFile} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Archival Colophon Footer with Developer Credit */}
      <footer className="border-t-2 border-[#141413] bg-[#EFEAE0]/60 mt-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#4E4B44]">
          <div className="space-y-1.5">
            <div className="font-editorial text-base font-semibold text-[#141413]">
              StateMachineBD v{data.meta.version}
            </div>
            <p className="leading-relaxed">
              Independent five-engine formal verification of the Constitution of the People&apos;s
              Republic of Bangladesh (1972–2026). All {data.meta.leanTheorems} kernel theorems
              verified without <code>sorry</code>, <code>native_decide</code>, or Mathlib.
            </p>
            <div className="pt-1 font-mono text-[11.5px] text-[#141413]">
              Developed by{' '}
              <a
                href="https://github.com/Faustus-Faber"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#006A4E] hover:underline"
              >
                Farhan Zarif (@Faustus-Faber) ↗
              </a>
            </div>
          </div>
          <div>
            <div className="font-mono font-semibold text-[#141413] mb-1">Primary Legal Sources</div>
            <p className="leading-relaxed">
              Official Ministry of Law portal (<code>bdlaws.minlaw.gov.bd</code>, English Act 367
              &amp; 10/12/2026 PDF with 106 footnotes, plus authoritative Bengali Act 957 under
              Art. 153(3)), Supreme Court of Bangladesh Appellate &amp; High Court Divisions
              (2024–2025 revivals), and Finance Ordinance 2025.
            </p>
          </div>
          <div>
            <div className="font-mono font-semibold text-[#141413] mb-1">
              Open-Source Repository &amp; Reproduction
            </div>
            <p className="font-mono text-[11px] bg-[#FFFEFA] border border-[#D8D1C4] px-3 py-2 text-[#141413]">
              git clone https://github.com/Faustus-Faber/StateMachineBD
            </p>
            <p className="mt-1.5 text-[11px] text-[#726D62]">
              Run <code>.\reproduce.ps1</code> locally · Press keys 1–9 to jump between folios.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
