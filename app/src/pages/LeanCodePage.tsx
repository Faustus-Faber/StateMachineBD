import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import type { LeanSourceFile, LeanSourcesPayload } from '../types';
import { ArchivalTag, FolioHeader, ReaderGuide } from '../components/ui';

const CATEGORY_ORDER = [
  'Automata',
  'Bills',
  'Cases',
  'Const',
  'Lang',
  'Kernel',
  'Central',
  'Rules',
  'Tests',
  'Root',
];

const LEAN_KW =
  /\b(import|namespace|end|open|theorem|def|structure|inductive|where|by|match|with|if|then|else|let|in|fun|for|do|return|private|protected|deriving|abbrev|quote_bd|enactment|bill|clause|test|#lint|#test|#cvecheck|#conflicts|#print|axioms|decide|omega|simp|exact|intro|induction|cases|rfl|rw|unfold|have|apply)\b/g;

function highlightLeanLine(line: string) {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('--') || trimmed.startsWith('/-') || trimmed.startsWith('-/') || trimmed.startsWith('*')) {
    return <span className="text-[#726D62] italic">{line}</span>;
  }

  // Split string literals first so keywords inside quotes stay clean emerald
  const segments = line.split(/("(?:[^"\\]|\\.)*")/g);
  return segments.map((seg, i) => {
    if (seg.startsWith('"') && seg.endsWith('"')) {
      return (
        <span key={i} className="text-[#006A4E]">
          {seg}
        </span>
      );
    }
    const parts = seg.split(LEAN_KW);
    return parts.map((p, j) => {
      if (j % 2 === 1) {
        const isProof = p === 'theorem' || p === 'quote_bd' || p === 'bill' || p === 'decide';
        return (
          <span
            key={`${i}-${j}`}
            className={isProof ? 'text-[#991B1B] font-semibold' : 'text-[#1D4ED8] font-medium'}
          >
            {p}
          </span>
        );
      }
      return <span key={`${i}-${j}`}>{p}</span>;
    });
  });
}

export default function LeanCodePage({
  initialFile,
}: {
  initialFile?: string | null;
}) {
  const [payload, setPayload] = useState<LeanSourcesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPath, setSelectedPath] = useState<string>(
    initialFile || 'StateMachineBD/Automata/ConflictProduct.lean'
  );
  const [search, setSearch] = useState('');
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const codeContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/lean_sources.json?v=2.3.0', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load lean_sources.json (${r.status})`);
        return r.json() as Promise<LeanSourcesPayload>;
      })
      .then(setPayload)
      .catch((e: unknown) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (initialFile) {
      setSelectedPath(initialFile);
      setActiveLine(null);
    }
  }, [initialFile]);

  const groupedFiles = useMemo(() => {
    if (!payload) return [];
    const q = search.trim().toLowerCase();
    const filtered = payload.files.filter((f) => {
      if (!q) return true;
      return (
        f.path.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.symbols.some((s) => s.name.toLowerCase().includes(q)) ||
        f.content.toLowerCase().includes(q)
      );
    });
    const map = new Map<string, LeanSourceFile[]>();
    for (const f of filtered) {
      map.set(f.category, [...(map.get(f.category) || []), f]);
    }
    return CATEGORY_ORDER.filter((c) => map.has(c)).map((c) => ({
      category: c,
      files: map.get(c)!,
    }));
  }, [payload, search]);

  const activeFile = useMemo(() => {
    if (!payload) return null;
    return payload.files.find((f) => f.path === selectedPath) || payload.files[0] || null;
  }, [payload, selectedPath]);

  const jumpToLine = (lineNum: number) => {
    setActiveLine(lineNum);
    const el = document.getElementById(`lean-line-${lineNum}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const copySource = async () => {
    if (!activeFile) return;
    await navigator.clipboard?.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  if (error) {
    return (
      <div className="border border-[#B91C1C] bg-[#FBEAEA] p-5 font-mono text-xs text-[#991B1B]">
        Could not load Lean 4 source bundle: {error}
      </div>
    );
  }

  if (!payload || !activeFile) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <div className="h-5 w-5 border-2 border-[#D8D1C4] border-t-[#141413] rounded-full animate-spin" />
        <div className="font-mono text-xs text-[#4E4B44]">
          Loading all 46 Lean 4.36 formal proof files…
        </div>
      </div>
    );
  }

  const lines = activeFile.content.split('\n');

  return (
    <div className="space-y-6">
      <FolioHeader
        folioNumber="05"
        sectionLabel={`lean/StateMachineBD · ${payload.totalFiles} Files · ${payload.totalLines.toLocaleString()} Lines`}
        title="Full Lean 4.36 Constitutional Proof Source Browser"
        summary="Read every single line of the Lean 4.36 formalization of Bangladesh’s Constitution directly in the browser — from the base-256 byte replay kernel and all 173 dual-track provisions to our 6 Product DFAs, 42 Charter tests, 3 real 2026 Bills, 7 mathematical cases, and zero-trust axiom audit."
        meta={
          <>
            <ArchivalTag tone="green">{payload.totalFiles} Lean files · 0 sorry</ArchivalTag>
            <ArchivalTag tone="ink">{payload.totalSymbols.toLocaleString()} indexed declarations</ArchivalTag>
          </>
        }
      />

      <ReaderGuide title="Why you can inspect every proof right here">
        Nothing in StateMachineBD is a hidden mock or hardcoded chart. Every theorem, verbatim
        constitutional citation (<code>quote_bd</code>), Product-DFA emptiness proof (
        <code>DFA.isEmpty_sound</code>), and 5-way mutation kill lives in the exact{' '}
        <strong>{payload.totalFiles} Lean 4.36 source files</strong> below. Search any article
        number (e.g. <code>a141C</code>, <code>a7A</code>, <code>a96</code>) or theorem name to
        jump straight to its machine-checked code.
      </ReaderGuide>

      {/* Quick Spotlight Pills for Key Files */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[11px] text-[#726D62] mr-1">Key proofs:</span>
        {[
          ['Product DFAs', 'StateMachineBD/Automata/ConflictProduct.lean'],
          ['DFA Kernel', 'StateMachineBD/Automata/DFA.lean'],
          ['JulyCharter2026', 'StateMachineBD/Bills/JulyCharter2026.lean'],
          ['25 PDF Bugs & Art. 153(3)', 'StateMachineBD/Cases/OfficialPrintDrift.lean'],
          ['Tax Cliffs', 'StateMachineBD/Cases/BangladeshTaxCliff.lean'],
          ['413 Mutants', 'StateMachineBD/Tests/Mutation.lean'],
          ['Zero-Trust Audit', 'StateMachineBD/Audit.lean'],
          ['173 Provisions & Drifts', 'StateMachineBD/Const.lean'],
        ].map(([label, path]) => (
          <button
            key={path}
            onClick={() => {
              setSelectedPath(path);
              setActiveLine(null);
            }}
            className={`border px-2.5 py-1 text-xs font-mono rounded-[2px] cursor-pointer transition-colors ${
              activeFile.path === path
                ? 'bg-[#141413] text-[#FFFEFA] border-[#141413] font-semibold'
                : 'bg-[#FFFEFA] text-[#4E4B44] border-[#D8D1C4] hover:border-[#141413]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main IDE Split Layout: Left File Explorer + Right Syntax-Highlighted Code Plate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#141413] bg-[#FFFEFA] min-h-[640px]">
        {/* Left Explorer Tree */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#D8D1C4] bg-[#F7F4EC] flex flex-col max-h-[720px]">
          <div className="p-3 border-b border-[#D8D1C4]">
            <div className="relative">
              <Icon
                icon="ph:magnifying-glass"
                className="w-3.5 h-3.5 text-[#726D62] absolute left-2.5 top-1/2 -translate-y-1/2"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 46 files, theorems, text…"
                className="w-full border border-[#D8D1C4] focus:border-[#141413] bg-[#FFFEFA] pl-8 pr-2.5 py-1.5 text-xs font-mono text-[#141413] rounded-[2px] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-3">
            {groupedFiles.map((group) => (
              <div key={group.category}>
                <div className="px-2 py-1 font-mono text-[10.5px] font-bold text-[#726D62] flex justify-between">
                  <span>{group.category}</span>
                  <span>{group.files.length}</span>
                </div>
                <div className="space-y-0.5">
                  {group.files.map((f) => {
                    const isSel = f.path === activeFile.path;
                    const shortName = f.path.split('/').pop() || f.path;
                    return (
                      <button
                        key={f.path}
                        onClick={() => {
                          setSelectedPath(f.path);
                          setActiveLine(null);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-[2px] font-mono text-[11.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isSel
                            ? 'bg-[#141413] text-[#FFFEFA] font-semibold'
                            : 'text-[#4E4B44] hover:bg-[#EFEAE0] hover:text-[#141413]'
                        }`}
                      >
                        <span className="truncate">{shortName}</span>
                        <span className={`text-[10px] shrink-0 ${isSel ? 'text-[#D8D1C4]' : 'text-[#726D62]'}`}>
                          {f.lines}L
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {groupedFiles.length === 0 && (
              <div className="px-3 py-6 text-center font-mono text-xs text-[#726D62]">
                No Lean files matched &ldquo;{search}&rdquo;.
              </div>
            )}
          </div>
        </aside>

        {/* Right Code Viewer + Symbol Jump Bar */}
        <div className="lg:col-span-9 flex flex-col min-w-0 max-h-[720px]">
          {/* Active File Header */}
          <div className="px-4 py-3 border-b border-[#D8D1C4] bg-[#EFEAE0]/60 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-xs font-bold text-[#141413] truncate">
                lean/{activeFile.path}
              </div>
              {activeFile.summary && (
                <div className="text-xs text-[#4E4B44] mt-0.5 truncate">{activeFile.summary}</div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <ArchivalTag tone="muted">{activeFile.lines} lines</ArchivalTag>
              <button
                onClick={copySource}
                className="inline-flex items-center gap-1 border border-[#141413] bg-[#FFFEFA] hover:bg-[#141413] hover:text-[#FFFEFA] px-2.5 py-1 rounded-[2px] font-mono text-[11px] font-semibold text-[#141413] cursor-pointer transition-colors"
              >
                <Icon icon="ph:copy-duotone" className="w-3.5 h-3.5" />
                {copied ? 'Copied' : 'Copy file'}
              </button>
              <a
                href={`https://github.com/Faustus-Faber/StateMachineBD/blob/main/lean/${activeFile.path}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 border border-[#D8D1C4] bg-[#FFFEFA] hover:border-[#141413] px-2.5 py-1 rounded-[2px] font-mono text-[11px] text-[#006A4E]"
              >
                GitHub ↗
              </a>
            </div>
          </div>

          {/* Indexed Symbol Jump Bar (Click any theorem / quote_bd / bill to scroll right to it!) */}
          {activeFile.symbols.length > 0 && (
            <div className="px-4 py-2 border-b border-[#D8D1C4] bg-[#F7F4EC]/70 flex items-center gap-1.5 overflow-x-auto">
              <span className="font-mono text-[10px] text-[#726D62] shrink-0 mr-1">
                Jump ({activeFile.symbols.length}):
              </span>
              {activeFile.symbols.slice(0, 40).map((s) => (
                <button
                  key={`${s.name}-${s.line}`}
                  onClick={() => jumpToLine(s.line)}
                  className={`shrink-0 border px-2 py-0.5 rounded-[2px] font-mono text-[10.5px] cursor-pointer transition-colors ${
                    activeLine === s.line
                      ? 'bg-[#006A4E] text-[#FFFEFA] border-[#006A4E]'
                      : 'bg-[#FFFEFA] text-[#4E4B44] border-[#D8D1C4] hover:border-[#141413]'
                  }`}
                >
                  <span className="opacity-65">{s.kind}</span> {s.name}
                </button>
              ))}
            </div>
          )}

          {/* Line-Numbered Syntax-Highlighted Lean 4 Code */}
          <div
            ref={codeContainerRef}
            className="flex-1 overflow-auto bg-[#FFFEFA] font-mono text-[12px] leading-[1.6]"
          >
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => {
                  const ln = idx + 1;
                  const hi = activeLine === ln;
                  return (
                    <tr
                      key={ln}
                      id={`lean-line-${ln}`}
                      className={hi ? 'bg-[#E6F3EE]' : 'hover:bg-[#F7F4EC]/70'}
                    >
                      <td className="select-none text-right align-top pr-3 pl-3 py-0 text-[#918A7C] border-r border-[#EFEAE0] w-12 bg-[#F7F4EC]/50">
                        {ln}
                      </td>
                      <td className="pl-4 pr-4 py-0 whitespace-pre text-[#141413]">
                        {highlightLeanLine(line)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
