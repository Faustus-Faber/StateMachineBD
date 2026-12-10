import type { Provision, NormSignal, SolvedProductDFA } from '../types';

export const COMMENCEMENT_DAY: number;
export const AUDIT_DAY: number;
export const CONST_EVENTS: string[];
export const CONST_EVENT_LABELS: Record<string, string>;

export type LawSnapshot = Record<string, string | null>;

export interface ParsedBill {
  name: string;
  title: string;
  track: 'gazette' | 'courtInForce';
  day: number;
  clauses: Array<Record<string, string>>;
}

export interface EnactResult {
  ok: boolean;
  steps: Array<{ sec: string; targetId: string; kind: string; ok: boolean; error?: string }>;
  after: LawSnapshot;
  touched: string[];
}

export interface LintFinding {
  severity: 'ERROR' | 'WARN' | 'INFO';
  code: string;
  message: string;
}

export interface CharterTestResult {
  name: string;
  doc: string;
  ok: boolean;
}

export interface CveCheckResult {
  verdict: 'VULNERABLE' | 'HARDENED';
  coupOpen: boolean;
  openCount: number;
  closedCount: number;
  cves: Array<{ id: string; desc: string; open: boolean }>;
}

export interface ConflictDFAsResult {
  flags: Record<string, boolean>;
  activeCount: number;
  activeDirectCount: number;
  activeStructuralCount: number;
  emptyCount: number;
  dfas: SolvedProductDFA[];
}

export function replayProvision(prov: Provision, track: 'gazette' | 'courtInForce', day?: number): string | null;
export function snapshotLaw(provisions: Provision[], track: 'gazette' | 'courtInForce', day?: number): LawSnapshot;
export function parseBill(src: string): ParsedBill;
export function enactBill(bill: ParsedBill, baseLaw: LawSnapshot): EnactResult;
export function lintBill(bill: ParsedBill, baseLaw: LawSnapshot): LintFinding[];
export function runCharterTests(law: LawSnapshot): CharterTestResult[];
export function runCveCheck(law: LawSnapshot): CveCheckResult;
export function signalsConflict(a: NormSignal, b: NormSignal): boolean;
export function runConflictDFAs(law: LawSnapshot): ConflictDFAsResult;
