# StateMachineBD — DESIGN.md (Anti-AI-Slop Design Contract)

## 1. Visual Direction & Editorial Identity
**Concept**: *The Dhaka Constitutional Gazette & Formal Verification Monograph*.
Inspired by official constitutional gazettes, Edward Tufte analytical monographs, Donald Knuth / Michael Sipser formal automata diagrams, and Financial Times / Observable editorial data journalism.

## 2. Color Tokens (Strict — Zero Gradients, Zero Purple, Zero Neon)
| Token | Hex | Purpose | Contrast vs Paper |
|---|---|---|---|
| `--paper` | `#F7F4EC` | Primary warm archival gazette canvas | — |
| `--surface` | `#FFFEFA` | Elevated folio sheet / diagram plate | — |
| `--well` | `#EFEAE0` | Recessed table header / code well | — |
| `--ink` | `#141413` | Primary archival carbon ink | 16.5:1 (AAA) |
| `--ink-muted` | `#4E4B44` | Secondary umber body text | 7.8:1 (AAA) |
| `--ink-faint` | `#726D62` | Captions, metadata, byte offsets | 4.8:1 (AA) |
| `--rule` | `#D8D1C4` | Hairline structural grid dividers | — |
| `--rule-strong` | `#141413` | Major editorial horizontal rules (1px / 2px) | — |
| `--bd-green` | `#006A4E` | Bangladesh sovereign bottle green (verified, `L(M)=∅`, pass) | 6.1:1 (AA+) |
| `--bd-green-wash` | `#E6F3EE` | Subtle safe highlight wash | — |
| `--bd-red` | `#B91C1C` | Sovereign redline crimson (conflict, drift, tax cliff) | 5.9:1 (AA+) |
| `--bd-red-wash` | `#FBEAEA` | Subtle conflict/redline wash | — |
| `--ochre` | `#8C4F0E` | Archival ochre warning / colonial ghost tag | 6.0:1 (AA+) |
| `--ochre-wash` | `#FBF3E4` | Subtle ochre highlight wash | — |

## 3. Typography (Zero Inter, Zero Space Grotesk, Zero Instrument Serif)
- **Display & Constitutional Prose**: `Fraunces` (optical-size variable editorial serif)
- **UI Sans**: `IBM Plex Sans` (sentence-case headings; crisp technical clarity)
- **Formal Proofs, Lean 4 Code & Numbers**: `IBM Plex Mono` (`font-variant-numeric: tabular-nums`)

## 4. One Repeated Layout Primitive
- **Broadsheet Ink Grid**: Every page uses crisp `1px`/`2px` horizontal ink rules (`border-t`) and vertical hairline columns (`divide-x`) on flat archival surfaces (`rounded-[3px]` max radius for controls, sharp/2px edges for major folios).
- **Explicitly Banned Patterns (Zero Tolerance)**:
  - NO permanent dark-mode SaaS shell
  - NO frosted glassmorphism (`backdrop-filter: blur`)
  - NO colored glows, drop-shadow halos, or CSS gradients
  - NO pill badge stacked above the hero `<h1>`
  - NO colored left-border stripe cards
  - NO 3-column identical icon-topped feature cards or numbered `01 / 02 / 03` step grids
  - NO floating cards nested inside cards
  - NO screaming all-caps section labels everywhere

## 5. Motion Principles
- Purposeful, restrained motion only: a crisp `layoutId` 2px ink underline for active navigation tabs, subtle directional page transitions (`180ms`), and formal signal dots moving along Bezier transition curves in the Product-DFA & Repeal graphs. Zero decorative floating or neon pulsing.

## 6. Code Hygiene
- `tsconfig.json` enforces `"strict": true`.
- Single source of truth for constitutional execution: `src/engine/engine.js` mirrored automatically from `web/engine.js` (100% parity-certified with Lean 4.36).
