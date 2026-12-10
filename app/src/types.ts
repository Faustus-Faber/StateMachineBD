export interface Revision {
  day: number;
  scope: 'both' | 'gazetteOnly' | 'courtOnly';
  auth: {
    kind: string;
    num?: number;
    sec?: string;
    case?: string;
    note?: string;
  };
  op: {
    op: 'create' | 'omit' | 'splice';
    pos?: number;
    old?: string;
    new?: string;
    body?: string;
    expected?: string;
  };
}

export interface Provision {
  id: string;
  title: string;
  part: string;
  adopted1972: string | null;
  gazetteToday: string | null;
  courtToday: string | null;
  revisions: Revision[];
}

export interface ColonialGhost {
  statute_title: string;
  section: string;
  url: string;
  kind: string;
  legal_category?: string;
  legal_note?: string;
  needle: string;
  snippet: string;
  raw_sha256: string;
}

export interface StatuteEntry {
  id: string;
  title: string;
  dependencies: Record<string, number>;
}

export interface CrossStatuteLink {
  src_id: string;
  src_title: string;
  dst_name: string;
  total_mentions: number;
  byte_pos: number;
  snippet: string;
}

export interface NormItem {
  art: string;
  actor: string;
  kind: string;
  quote: string;
}

export interface CudaEraEntry {
  id: string;
  name: string;
  survival_rate_pct: number;
  capture_rate_pct: number;
  mttc_years: number;
}

export interface CudaTelemetry {
  gpu?: {
    name?: string;
    sm_count?: number;
    state_struct_bytes?: number;
  };
  benchmark?: {
    total_timelines?: number;
    total_state_steps?: number;
    kernel_time_ms?: number;
    billion_steps_per_sec?: number;
    million_timelines_per_sec?: number;
  };
  eras?: CudaEraEntry[];
}

export interface PatchBitSpec {
  bit: number;
  key: string;
  label: string;
}

export interface PatchMatrixEntry {
  open_cves: number;
  patched_cves: number;
  capture_reachable: boolean;
  min_steps_to_capture: number | null;
  action_chain: string[];
  statuses?: Record<string, string>;
}

export interface PatchMatrixData {
  patch_bits: PatchBitSpec[];
  combinations: number;
  total_z3_proofs: number;
  solve_time_ms: number;
  matrix: Record<string, PatchMatrixEntry>;
}

export interface ProvisionAccounting {
  baseArticles: number;
  letteredAct367Articles: number;
  act367ArticleEntries: number;
  act367ActiveArticles: number;
  act367OmittedArticles: number;
  preambleEntries: number;
  revivedChapterIIAArticles: number;
  totalDualTrackProvisions: number;
  activeOnGazette2026: number;
  activeOnCourtInForce2026: number;
  activeOnAtLeastOneTrack2026: number;
  omittedOnBothTracks2026: string[];
  officialPdfFootnotes: number;
  judicialOverrideDrifts2026: number;
  printTypoOnlyDrifts2026: number;
  totalDriftingProvisions2026: number;
}

export interface BilingualArt7A {
  rule: string;
  banglaSourceUrl: string;
  banglaSourceSha256: string;
  banglaVerbatim: string;
  banglaKeyPhrase: string;
  englishVerbatim: string;
  legalEffect: string;
}

export interface SMBDData {
  meta: {
    version: string;
    leanFiles: number;
    leanLines: number;
    leanTheorems: number;
    auditedMasterTheorems: number;
    mutantsTotal: number;
    mutantsKilled: number;
    charterTests: number;
    productDFAs: number;
    productDFAsDirect?: number;
    productDFAsStructural?: number;
    pdfBugs: number;
    pdfBugsBody?: number;
    pdfBugsFootnotes?: number;
    officialFootnotes?: number;
    provisions: number;
    revisions: number;
    drifting2026: string[];
    judicialDrifts2026?: string[];
    typoDrifts2026?: string[];
    subJudiceStayed2026?: string[];
    provisionAccounting?: ProvisionAccounting;
    colonialGhosts: number;
    statutesScanned: number;
    deonticNorms: number;
    landingRefs: number;
    danglingRefs: number;
    bilingualArt7A?: BilingualArt7A;
  };
  history: {
    provision_count: number;
    revision_count: number;
    drifting_2026: string[];
    judicial_drifts_2026?: string[];
    typo_drifts_2026?: string[];
    sub_judice_stayed_2026?: string[];
    provision_accounting?: ProvisionAccounting;
    provisions: Provision[];
  };
  billsSrc: Record<string, string>;
  central: {
    ghost_count: number;
    statute_count: number;
    statutes: StatuteEntry[];
    colonial_ghosts: ColonialGhost[];
    cross_statute_citations: CrossStatuteLink[];
  };
  refsSummary: {
    landing_count: number;
    dangling_court: Array<{
      src_id: string;
      pos: number;
      words: string;
      dst_id: string;
    }>;
  };
  rulesSummary: {
    actor_counts: Record<string, number>;
    kind_counts: Record<string, number>;
  };
  norms: NormItem[];
  jsParity: Record<string, unknown>;
  parity4: Record<string, unknown>;
  cuda: CudaTelemetry;
  patch128: PatchMatrixData;
  cves: unknown;
  axiomAudit: string[];
}

export type PageId =
  | 'overview'
  | 'dfa'
  | 'cloth'
  | 'bill'
  | 'lean'
  | 'cases'
  | 'central'
  | 'norms'
  | 'vault';

export interface LeanSymbol {
  kind: string;
  name: string;
  line: number;
}

export interface LeanSourceFile {
  path: string;
  category: string;
  lines: number;
  summary: string;
  symbols: LeanSymbol[];
  content: string;
}

export interface LeanSourcesPayload {
  totalFiles: number;
  totalLines: number;
  totalSymbols: number;
  files: LeanSourceFile[];
}

export interface NormSignal {
  deontic: 'silent' | 'obligatory' | 'permitted' | 'forbidden';
  tier: string;
}

export interface DeonticMachine {
  label: string;
  states: string[];
  start: string;
  step: (q: string, ev: string) => string;
  output: (q: string) => NormSignal;
}

export interface SolvedProductDFA {
  id: string;
  name: string;
  articles: string;
  kind: string;
  legalTier?: 'TIER_1_DIRECT' | 'TIER_2_STRUCTURAL';
  legalCategory?: string;
  legalCategoryLabel?: string;
  severity: string;
  summary: string;
  remedy: string;
  flagActive: boolean;
  isEmpty: boolean;
  hasConflict: boolean;
  witness: string[] | null;
  reachableCount: number;
  reachableStates: [string, string][];
  acceptingStates: [string, string][];
  transitions: Array<{ from: [string, string]; ev: string; to: [string, string] }>;
  relevantEvents: string[];
  machineA: DeonticMachine;
  machineB: DeonticMachine;
}
