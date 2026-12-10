import React from 'react';
import { Icon } from '@iconify/react';

export type StampTone = 'ink' | 'green' | 'red' | 'ochre' | 'muted';

/** Sharp archival stamp tag — crisp borders, WCAG AA+ contrast. */
export function ArchivalTag({
  tone = 'ink',
  children,
  className = '',
}: {
  tone?: StampTone;
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<StampTone, string> = {
    ink: 'bg-[#141413] text-[#FFFEFA] border-[#141413]',
    green: 'bg-[#E6F3EE] text-[#00573F] border-[#006A4E]/45',
    red: 'bg-[#FBEAEA] text-[#991B1B] border-[#B91C1C]/45',
    ochre: 'bg-[#FBF3E4] text-[#7A440B] border-[#8C4F0E]/40',
    muted: 'bg-[#EFEAE0] text-[#4E4B44] border-[#D8D1C4]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium tracking-[0.01em] whitespace-nowrap ${styles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Editorial Monograph Section Header — sentence case, Fraunces display, 2px ink rule. */
export function FolioHeader({
  folioNumber,
  sectionLabel,
  title,
  summary,
  meta,
}: {
  folioNumber: string;
  sectionLabel: string;
  title: string;
  summary: string;
  meta?: React.ReactNode;
}) {
  return (
    <header className="border-t-2 border-[#141413] pt-4 pb-6 mb-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-mono text-[#726D62] mb-2">
        <span>
          Folio {folioNumber} — {sectionLabel}
        </span>
        {meta && <div className="flex items-center gap-2 flex-wrap">{meta}</div>}
      </div>
      <h1 className="display-headline text-3xl sm:text-[38px] font-semibold text-[#141413]">
        {title}
      </h1>
      <p className="mt-2.5 text-[15px] text-[#4E4B44] max-w-3xl leading-[1.65]">
        {summary}
      </p>
    </header>
  );
}

/** Plain-English Reader Explainer Box — explains formal results clearly without jargon. */
export function ReaderGuide({
  title,
  children,
  leanFile,
  onOpenLean,
}: {
  title: string;
  children: React.ReactNode;
  leanFile?: string;
  onOpenLean?: (filePath: string) => void;
}) {
  return (
    <div className="border border-[#D8D1C4] bg-[#EFEAE0]/60 p-4 sm:px-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
      <div className="space-y-1 max-w-4xl">
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#00573F]">
          <Icon icon="ph:book-open-text-duotone" className="w-4 h-4 shrink-0" />
          <span>{title}</span>
        </div>
        <div className="text-[13.5px] text-[#3B3832] leading-[1.62]">{children}</div>
      </div>
      {leanFile && onOpenLean && (
        <button
          onClick={() => onOpenLean(leanFile)}
          className="shrink-0 inline-flex items-center gap-1.5 border border-[#141413] bg-[#FFFEFA] hover:bg-[#141413] hover:text-[#FFFEFA] px-3 py-1.5 rounded-[2px] font-mono text-[11.5px] font-semibold text-[#141413] transition-colors cursor-pointer self-start"
        >
          <Icon icon="ph:file-code-duotone" className="w-3.5 h-3.5" />
          Read {leanFile.split('/').pop()}
        </button>
      )}
    </div>
  );
}

/** Clean Hairline Folio Frame — our single repeated architectural layout primitive. */
export function FolioRule({
  title,
  right,
  children,
  className = '',
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`border-t border-[#141413] pt-4 ${className}`}>
      {(title || right) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          {title && (
            <h2 className="font-editorial text-xl font-semibold text-[#141413] tracking-[-0.015em]">
              {title}
            </h2>
          )}
          {right && <div className="flex items-center gap-2 flex-wrap">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
