# Gate A RC2 — Scope decisions, 12 December 2026

**Authority:** Sam, Protocol Authority; decisions approved in the ChatGPT working session on 12 December 2026. Recorded by ChatGPT (OpenAI) under separately authorised RC2-D01. This branch/PR is a draft documentary transcription, not independent review or gate acceptance.
**Baseline:** `49648045cc647fbf06636ccc89447447169338d8` (main). The seven criteria in GATE_A_ENTRY.md §4 are unchanged. RC1 remains closed NOT PASSED and ineligible as study data.

| Decision | Approved disposition |
|---|---|
| D1 (Criterion 5 interpretation) | Independently verified local tagged build suffices for Gate A if actual runtime provenance and per-file instruction resolution are demonstrated. Separately verify hosted deployment before external transfer. Local evidence does not establish hosted behaviour. |
| D2 | Clean unmodified validation at exact tagged commit, independently repeated or verified. |
| D3 | Unique highest valid signal count → corresponding signal; positive tie for highest → MIXED; zero valid signals → UNKNOWN. MIXED examines competing pathways; UNKNOWN examines missing/unusable coverage. Preserve NOT APPLICABLE and undefined counts. Correct before RC2; check all downstream contracts. |
| D4 | Distinguish signal distribution, material disagreement and potentially non-aggregable constraints. Full distribution and substantive dissent/constraint examination must be accessible; no vote, veto or recommendation inferred from a count. Require additional implementation before RC2 only if current representation/disclosure is inadequate for Criterion 7; any such work separately scoped. |
| D5 | Register source-verified L-30 deterministic fallback truncation. Defer engineering to RC3 conditionally, subject to RC2 evidence and authority disposition. |
| D6 | Inspect all fallback events against exact hash-verified source and selected compressed response; record omissions and significance. No fallback in a verified complete inventory: NOT EXERCISED. Unverifiable evidence: BLOCKED. Escalate consequential loss against relevant gate criteria. |
| D15 | Use lockfile-enforced npm ci for RC2; defer CI workflow change unless local reproducibility exposes a material problem and separately authorised. |

**Implementation authorisations:** RC2-D01 documentation-only, exactly this file, LIMITATIONS_REGISTER.md and GATE_A_RC2_PREPARATION.md. RC2-E01 separate draft engineering PR for L-18 semantics and specified downstream/test compatibility, at the same baseline. No instruction-file or instruction-loader routing changes under E01: prepare minimal pin change proposal for separate authority. No L-30 engineering or new L-21 UI scope granted. Decision 7 applies, maximum two independent review rounds, no unapproved path expansion or weakening acceptance checks. Claude reviews the exact submitted head and evidence before any separately reserved merge decision.

**Exact originally authorised E01 paths (12 December 2026; D01-3):**

- `src/signal-tally.js` — aggregate calculation.
- `src/pipeline.js` — consistent propagation.
- `src/prompt-builders.js` — Surface Map and Probe compatibility.
- `src/runtime/governance-compression.js` — dominant signal extraction only.
- `App_FINAL.jsx` — signal parsing, status and presentation compatibility.
- `docs/LIMITATIONS_REGISTER.md` — L-18 status and history.
- `test/verify-signal-tally.js`
- `test/verify-limitation-fixtures.js`
- `tests/fixtures/synthetic/limitations-l18-l21.json`
- `test/verify-prompt-builders.js`
- `test/verify-governance-compression.js`

Only assertions encoding superseded D3 semantics may be changed under the original mandate; preserve identifiable historical observations and retain unrelated checks. The listed shared-parser paths do not authorise other changes to their functions. Further Director-signal semantics, colour changes beyond the original mandate, instruction routing and additional test paths remain subject to separate explicit authority where required.

**Integration control (D01-2):** Proposed order for separate Protocol Authority merge decisions is documentary reconciliation first, then engineering and separately authorised instruction alignment as a coherent integrated candidate. This is a proposal, not merge permission. Both draft PRs touch LIMITATIONS_REGISTER.md. After any authorised integration or base/head change, reconcile dated status statements against actual code and review the exact resulting diff/register again before acceptance. Textual mergeability does not establish semantic consistency.

**Outstanding scope decisions (not the engineering delegation rule Decision 7):** D7 (remaining limitation dispositions), D8, D9, D10, D11, D12, D13, D14 and D16. Formal validation-protocol adoption and actual custody/provider controls remain prerequisites for first eligible live run. Register completeness/accuracy and all seven gate determinations remain reserved. No candidate freeze, tag, deployment, fixture registration, live run, transfer or merge authorised.

## Corrective dispositions — independent review round 1, 12 December 2026

Protocol Authority approved A–E in the working session after conditional passes on PRs #100 and #101. These do not authorise merge or a second independent review before the corrected work is ready.

| Disposition | Approved scope |
|---|---|
| A | Probe receives authoritative counts and highest tied set; unique PROCEED challenges proceeding; unique CAUTION/HALT challenges inaction; CAUTION/HALT tie examines inaction and distinguishes conditional action/rejection; PROCEED-containing ties examine competing pathways; three-way tie examines all; UNKNOWN examines unusable/missing coverage. Aggregate D3 unchanged. |
| B | Preserve six distinct individual Director states; prepare exact expanded schema/producer/consumer/test mandate for separate implementation approval. |
| C | Narrow UI signal-colour and canonical PRELIMINARY parsing corrections; neutral MIXED/UNKNOWN; actual leading signal determines colour, not explanatory words. No wider UI redesign. |
| D | Register newly confirmed fallback signal attribution (L-31) and canonical preliminary parsing defect (L-32); no automatic closure. |
| E | Prepare expanded exact-path immutable instruction alignment mandate for separate approval; no instruction or pin changes yet. |

E01-1 through E01-7 are the independent review findings; apply only authorised corrections in existing path boundaries. D3 and corrective approval A–E authorise replacement of superseded D3 assertions with equally or more demanding prospective checks; preserve original fixture observations/notes and all unrelated checks. No unrelated test weakening is authorised. The immutable instruction bridge remains draft-only. E01-3 implementation and E02 require separate approval. Re-review the exact integrated head and register before any separate merge determination.

**Evidence:** source and docs inspected at baseline; L-30 caps and source-hash capture verified in code, not exercised end-to-end. No validation evidence is created by this document.
