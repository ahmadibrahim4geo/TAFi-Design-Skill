# <img src="docs/assets/tafi-logo.svg" alt="TAFi Design Skill logo" width="36" height="36" align="center" /> TAFi Design Skill

**Task-First Interface Design (`Task-First Design` / تافي)** — a general-purpose, bilingual (English/Arabic RTL) interface design skill for AI coding agents.

TAFi starts from **who is acting, what they need to do, what evidence informs the decision, what constraints apply, and what must not break** — rather than defaulting to generic landing-page templates or narrow centered containers. It covers web tools, workbenches, maps, dashboards, stores, multi-page sites, booking flows, documentation, and mobile/RTL layouts.

- **Current version:** `0.2.4` (local candidate — *not yet independently certified*)
- **Identifier:** `tafi-design-skill`
- **Runtime dependencies:** None for instructions and static examples; **Node 18+** (zero npm dependencies) for the optional local knowledge retriever `scripts/retrieve.mjs`.
- **Interactive overview & invocation workbench:** [docs/index.html](docs/index.html)
- **Live examples:** [Visual Atlas (48 cards)](examples/visual-atlas/index.html) · [Operations Dashboard](examples/ops-dashboard/index.html) · [React 18 Framework Workbench](examples/framework-app/index.html) · [Multi-Page Site](examples/multipage/index.html) · [Booking Flow](examples/booking/index.html)

---

## Core Principles

1. **Scope Control Before Editing:** Every request is classified into one of six modes (`Critique`, `Suggestion`, `Touch`, `Build`, `Redesign`, or `Non-design`) so critique requests never modify files and small tweaks never trigger unrequested redesigns.
2. **Full-Viewport Adaptive Workspace vs. Reading Measure:** Restrict `max-width: 60–75ch` strictly to continuous reading prose. Tools, maps, editors, prompt builders, dashboards, tables, and galleries expand cleanly across the full viewport (`width: 100%` / Split-Pane / adaptive grids) without wasting side margins or clipping `<select>` controls and previews.
3. **No Default Landing-Page Bias:** Identify the screen archetype first (`Workbench`, `Gallery/Explorer`, `Reading/Docs`, `Portfolio/CV`, `Booking/Flow`, or `Marketing/Landing`). Tools and builders open directly on the working surface above the fold instead of burying it behind a repeated hero banner, three buttons, numbered cards, and KPI strips.
4. **Arabic/RTL & Accessibility First:** Proper `lang`/`dir`, logical CSS properties, `bdi` isolation for mixed text, AA contrast, visible focus outlines, keyboard operability, `>= 44px` touch targets, and `prefers-reduced-motion` static fallbacks.
5. **Honest Evidence & Limits:** Distinguish automated checks from human visual review, real mobile devices, spoken screen readers, and cross-runtime isolated comparisons.

---

## Invocation

Invoke TAFi explicitly in English or Arabic using any of:

- `TAFi Design Skill`, `TAFi`, `tafi`, `Task-First Design`
- «تافي»، «تافي ديزاين»، «تافي ديزاين سكيل»، «تاسك فيرست»
- Or natural interface requests such as *"design this screen"*, *"critique this layout"*, *"the top area looks empty"*, *"it's cramped in the middle with wasted space"*, *"make it work on mobile"*.

Non-design tasks (SQL fixes, backend logic, general algorithms with no UI decision) do **not** activate TAFi.

### Quick Installation

Copy the runtime files listed in `runtime-manifest.json` (`SKILL.md`, `references/`, `knowledge/`, `schemas/`, `scripts/retrieve.mjs`, `examples/`, `docs/`, `README.md`, `CHANGELOG.md`) into your agent's skill directory while preserving relative paths:

| Agent / Host | Target Skill Directory | Status |
|---|---|---|
| **Google Antigravity** | `.agents/skills/tafi-design-skill/` (or global skills folder) | Skill files compatible; desktop host detected locally (no headless CLI) |
| **OpenAI Codex** | `.agents/skills/tafi-design-skill/` | Skill files compatible; fresh auto-invocation test pending |
| **Claude Code** | `.claude/skills/tafi-design-skill/` | Skill files compatible; fresh auto-invocation test pending |
| **OpenCode** | `.opencode/skills/tafi-design-skill/` | Prior short session loads observed; isolated `v0.2.4` cohort pending |
| **Prompt Fallback (any model)** | Paste `SKILL.md` + 1–2 relevant cards from `knowledge/patterns.jsonl` | Supported via [references/integrations.md](references/integrations.md) |

> If a host requires a slug identifier without spaces, keep the folder name `tafi-design-skill` and retain `TAFi Design Skill` as the brand title.

---

## Local Knowledge Retrieval (Optional)

No npm packages or network connection required (Node 18+):

```bash
# Arabic or English task query
node scripts/retrieve.mjs --text "interactive map workbench wasting half the screen without landing page" --limit 3
node scripts/retrieve.mjs --text "نموذج عربي ورسالة الخطأ بعيدة عن الحقل" --limit 3

# Structured journey card query
node scripts/retrieve.mjs --journey path/to/journey.json --limit 3

# Validate a new before/after case record
node scripts/retrieve.mjs --validate-case path/to/case.json
```

Verify repository integrity, manifest hashes, knowledge schemas, retrieval probes, and internal links locally (same checks run in GitHub Actions):

```bash
node scripts/verify-repo.mjs
```

---

## Repository Contents

| Path | Purpose |
|---|---|
| `SKILL.md` | Concise entry instructions (131 lines), scope table, conditional loading index, and delivery contract |
| `references/` | 18 conditional guides (task analysis, flows, IA, content/trust, visual design, art direction, alternatives, components, motion, design system, visual assets, Arabic/RTL, platforms, devices/viewports, research method, glossary, integrations, acceptance examples) |
| `knowledge/` | 48 visual pattern cards (`6 × 8` axes), 16 before/after learning cases (`C01–C16`), and 32 documented sources with honest fetch/limit metadata |
| `schemas/` | JSON Schemas for journeys, patterns, cases, sources, and evaluations |
| `scripts/retrieve.mjs` | Zero-dependency Arabic/English knowledge retriever and case validator |
| `scripts/verify-repo.mjs` | Deterministic CI verification script for frontmatter, manifest hashes, schemas, links, and retrieval probes |
| `examples/` | Original offline HTML/CSS/JS examples, the 48-card Visual Atlas, 16 before/after pairs, acceptance fixtures (`A01`, `A04`, `A05`, `A06`), and a pre-bundled React 18 example |
| `docs/index.html` | Interactive bilingual invocation workbench & project overview (self-contained, dogfoods TAFi `0.2.4`) |
| `index.html` | Root portal redirecting GitHub Pages `/` cleanly to `docs/index.html` |
| `runtime-manifest.json` | SHA-256 inventory of the 118 runtime bundle files |
| `CHANGELOG.md` | Release history and `0.2.4` updates |

---

## What Changed in `0.2.4`

- **Anti-AI-Clutter & Visual Hygiene:** Adapted verifiable anti-slop discipline inspired by Google's `gemini-frontend-design` (Apache-2.0, documented as source `S32`) while preserving TAFi's Task-First scope control and Arabic/RTL guards: no pre-heading `.eyebrow`/`.kicker` labels, no decorative non-interactive badges/chips (capsule or bordered box), no fake `01`/`02` prefixes or `LIVE`/`SCROLL` cues, no nested card-in-card cages, and max one primary CTA per content section (using segmented toggles, tabs, radios, switches, or `<select>` for choices).
- **3-Size Body Typography Discipline (with Arabic/RTL Guard):** At most 2 font families (`tabular-nums` instead of a 3rd monospace font unless building a code/terminal tool), at most 3 body font sizes below the hero (4th compact step only for dense dashboards/tables; hero `h1` and navbar brand wordmark exempt), zero `< 13px` text above the fold, consistent paragraph/list sizing, and an explicit guard restricting tight display tracking (`-0.02em..-0.05em`) and `0.9–1.0` line-height strictly to Latin scripts so Arabic ligatures and diacritics never break.
- **Non-Split Hero Directions & Palette Restraint:** When a page genuinely earns a hero, abandon the `50/50` split + bottom KPI strip template (`<= 25` words, borderless `y = 0` header bleed with clean scroll separation, 4 spatial directions, and sustained craft below the fold) and look beyond automatic beige+terracotta or dark+neon-purple palettes.
- **Copy, Motion, Generated Imagery & Below-the-Fold Critique:** Benefit-led headings without `<br><em>` splits or generated em-dash/AI filler (preserving user copy verbatim); explicit CSS transition properties (`140–240ms` ease-out, zero `transition: all`, zero `ease-in`, zero idle bobbing, hero headlines never stuck at `opacity: 0`); aspect-ratio-matched generated imagery with clean negative space; and desktop **scrolled below-the-fold** screenshot checks in `SKILL.md` §7.
- **Knowledge & Atlas Sync:** Added `S32` to `knowledge/sources.jsonl`, enriched `axis2-data-over-decoration`, `axis4-type-scale`, `axis4-numerals-context`, and `axis8-state-change-motion` (still 48 cards), synced `examples/visual-atlas/data.js`, and added anti-clutter/typography retrieval cues in `scripts/retrieve.mjs`.

## What Changed in `0.2.3`

- **Full-Viewport Adaptive Workspace Rule:** Distinguished reading measure (`60–75ch` on prose only) from workbench containers (`100%` / Split-Pane / adaptive grids) across `SKILL.md`, `references/devices-and-viewports.md`, `references/visual-design.md`, `references/art-direction.md`, `references/components.md`, `references/flows.md`, `references/design-system.md`, `references/glossary.md`, and `references/acceptance-examples.md`.
- **Anti-Default Landing-Page Rule:** Added explicit screen-archetype selection and the **Workbench** direction family so tools, editors, maps, and portfolios open on the working surface or live evidence instead of generic hero + KPI templates.
- **Knowledge & Retrieval Upgrades:** Deepened `axis1-whitespace-structure`, `axis2-data-over-decoration`, `axis3-measure`, and `axis3-column-span` (still 48 cards, `6 × 8`) and added Arabic/English retrieval cues for dead side margins, full-viewport layouts, and tool-first workflows.
- **Reference Examples Aligned:** Widened `ops-dashboard` (`1408px` at `1440×900`), `visual-atlas` (`1408px`, 3 columns at `1700px+`), `framework-app` (`1376px`), `two-lamps/store-a` & `store-b` (`1408px`), `booking` (`1408px`), and `docs/index.html` while keeping prose paragraphs constrained to readable measure.
- **Interactive Project Overview:** Redesigned `docs/index.html` as a bilingual full-viewport invocation workbench rather than a static landing page.

---

## Quality Status & Disclosed Limits

In the separate development harness (`0.2.4`, runtime pin `86b918d133a5de4896400060309e4fad66e135354e672b5c5016fcb0847939c6`):

- **Automated local suites (7/7 passing):** **388 passed, 0 failed, 10 blocked** (`structure: 22`, `knowledge: 29`, `routing: 9/1`, `ui: 59/1`, `a11y: 142/3`, `visual: 93/5`, `evaluation: 34`).
- **Browser verification on Windows:** Chrome `159`, Edge `159` (native 200% zoom 7/7), and Firefox `159` (WebDriver BiDi Enter/Space journeys 8/8 each + native 200% page & text-only zoom 14/14).
- **Open / Pending (not claimed as passed):**
  - Isolated multi-arm comparison rounds (`isolated-v2`: `0/120` official, `0/16` retrospective `A01–A08`, `0/9` stability) — OpenCode free-tier runs hit HTTP 429 cooldown; multi-runtime workspace export (`antigravity`, `codex`, `claude`, `gemini-cli`) is supported in the dev harness while keeping cohorts separate.
  - Independent human visual/UX review (28 automated previews prepared across 7 samples).
  - Real physical Android/iOS/tablet devices, Safari/WebKit, live spoken screen readers (NVDA/Narrator/VoiceOver/TalkBack), real user bilingual/touch review, and real Windows High Contrast mode.
  - Fresh auto-invocation verification across every agent runtime.

**Adoption status:** Local candidate (`not_adopted`). Automated test success alone never constitutes independent certification.

---

## Privacy & Local User Assets

Local user projects (such as `tests/Storm_Drainage_Calculation_dashboard/`) and validation resume archives (`TAFi_VALIDATION_RESUME_*.zip`) are excluded via `.gitignore` and never uploaded to this repository.
