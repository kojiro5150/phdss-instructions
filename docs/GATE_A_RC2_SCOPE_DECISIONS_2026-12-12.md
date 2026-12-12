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


## Authority reconciliation and bounded post-stop decision — 12 December 2026 (D02)

This dated addendum supersedes ONLY stale prospective implementation-status statements above, not historical decisions or gate criteria. Original authority was granted prospectively in the working conversation, not created retrospectively here. The repository record and PR descriptions were not updated when E02–E04 were authorised; this is an audit-trail omission by ChatGPT, not evidence of absent authority. Do not erase the chronology.

**Original Protocol Authority reply:** “Authorise RC2-E03 and RC2-E02 within the specified path boundaries and Decision 7 controls. E03 first if both are authorised. No merge.”

- **E03:** six individual source-classified states, additive Governance Record vocabulary, source-consistent model and deterministic compression; preserve aggregate count fields, historical compatibility and unrelated acceptance tests. Exact permitted paths: `src/signal-tally.js`, `src/governance-record-contract.js`, `src/runtime/governance-compression.js`, `src/pipeline.js`, `App_FINAL.jsx`, `test/verify-signal-tally.js`, `test/verify-governance-contracts.js`, `test/verify-governance-compression.js`, `test/fixtures/governance-record-contracts.js`, `test/verify-pipeline.js`, `docs/GOVERNANCE_RECORD_CONTRACT.md`, `docs/LIMITATIONS_REGISTER.md`. Implementation commit `a46684b01c12627d9be936d6044d3be6497cfdca`.
- **E02:** two immutable instructions, resolve placeholders, independent per-file source expectations and hashes, preserve other nineteen sources, historical verification and unrelated tests. Exact permitted paths: `surfacemap.md`, `probe.md`, `src/runtime/instruction-loader.js`, `src/prompt-builders.js`, `scripts/verify-governance-provenance-v2.mjs`, `test/verify-runtime-orchestration.js`, `test/verify-rc2-provenance-bundle.mjs`, `test/verify-prompt-builders.js`, `test/verify-deployment-provenance.mjs`, `test/fixtures/prompt-builder-equivalence.js`, `docs/LIMITATIONS_REGISTER.md`. Instruction-only source commit `4ef27e91546aad3dd52db27e186233011c6f9230`; integration commit `3de46fd2e11a56b902c5c75933dffd1468656c6c`.
- **E04:** subsequent explicit reply “Authorise RC2-E04 for test/verify-rc2-pipeline-integration.mjs only, as specified. Preserve all acceptance assertions, rerun validation and report the exact head. No merge.” Sole path `test/verify-rc2-pipeline-integration.mjs`. Commit `d66b6bb62e1b657784834ee386035f33b43ddbd2`. Correct synthetic CAUTION source/brief inconsistency and expected three-pin routing; retain all acceptance assertions. No runtime changes.

The combined engineering PR at the round-two head touches 23 files, all within the union of approved scopes. Permission to touch a path is not permission for unrelated changes. R2-6's correction from 14 to 13 directors was a factual alignment with the runtime registry during E02, not separately identified in the original mandate. Record it explicitly for Protocol Authority scrutiny; D02 authorises this reconciliation, not a claim of prior specific approval.

### Review chronology and evidence

- Round 1: reviewer CONDITIONAL PASS on D01 at `1d8609ab90bdac448c338763e8a22f8080858681` and E01 at `225802bfaabfe4dd9295282fcab616a1554858c8`; A–E approved; D01-1–5 corrected, D01-6 registers L-31/L-32; E01-1–7 addressed through A–E/E02–E04. Preserve original findings and correction history.
- Round 2: reviewer CONDITIONAL PASS on D01 at `fcef3e272051f67b27ce96758a50a5a61849a51e` and engineering at `d66b6bb62e1b657784834ee386035f33b43ddbd2`. Reviewer reports clean lockfile installation, validation and build on both, matching pinned working-tree bytes, CDN content retrieval for two amended files (not CDN byte hashes), zero changed classifications in 26 calibration outputs, and aborted trial integration with a register conflict. These are reviewer-reported results, not independently rerun by ChatGPT. GitHub CI on the engineering head succeeded (run 48928818742). No eligible RC2 run or Gate A readiness established.
- The original Decision 7 two-round delegation is exhausted. No automatic third round or ongoing correction authority.

**New explicit Protocol Authority reply:** “Approve D02, E05, PIN, REVIEW as the new bounded Protocol Authority determination following the Decision 7 two-round stop. Documentation first, then authorised engineering. No merge, tag, deployment or live run.”

D02 permits only `docs/GATE_A_RC2_SCOPE_DECISIONS_2026-12-12.md`, `docs/GATE_A_RC2_PREPARATION.md`, `docs/LIMITATIONS_REGISTER.md` and PR #100/#101 descriptions. E05 permits only `src/prompt-builders.js`, `test/verify-prompt-builders.js`, `scripts/verify-governance-provenance-v2.mjs`, `scripts/verify-governance-bundle.mjs`, `test/verify-rc2-provenance-bundle.mjs`, `App_FINAL.jsx`, `test/verify-signal-tally.js`, `src/signal-tally.js`, `docs/LIMITATIONS_REGISTER.md`. E05 restores compatible signal-analysis instructions, adds real pinned-prompt tests, exposes independently specified historical sources in both verifier CLIs and tests them, aligns dashboard classification, rejects invalid counts, and documents remaining discrepancies. No instruction file/pin change, stress-trigger algorithm change, wider UI redesign or unrelated weakening. Stop at any additional path or control change.

PIN: future separately authorised merge must preserve `4ef27e91546aad3dd52db27e186233011c6f9230` in main ancestry by a merge commit, not squash/rebase. Verify reachability after any authorised merge and before branch deletion. This is not merge permission; keep branch intact.

REVIEW: one final independent exact-head review under this new finite mandate, explicitly distinct from the exhausted original two-round delegation. No further automatic correction or review cycles. Residual findings return directly to Protocol Authority. Any post-review integration/head change requires explicit handling of Decision 7's exact-head review requirement; do not imply this exception authorises unreviewed merge or additional rounds.

| Finding | Disposition under D02/E05/PIN/REVIEW |
|---|---|
| R2-1 | Record prospective authority and paths, correct both PR descriptions before merge. |
| R2-2 | PIN preservation rule approved; reachability verification pending actual authorised merge. |
| R2-3 | E05 restores authoritative-count interpretation, HALT domain clustering, consequential signals and absent-domain discipline. Record real prompt structure differs from RC1; review positive pinned-prompt tests. |
| R2-4 | E05 exposes reviewer-supplied historical source expectations in both CLIs, not inferred from manifest. |
| R2-5 | E05 aligns dashboard with authoritative source classifier. Stress trigger remains separate, potentially conservative but divergent; document under L-18/L-20/L-31. Reviewer observed 0/26 changed classifications, not proof of harmlessness. |
| R2-6 | Record factual 13-director correction as above. |
| R2-7 | Reconcile register after integration; preserve both branches' dated notes. No closure without evidence or register acceptance. |
| R2-8 | E05 invalid counts throw; UNKNOWN reserved for zero valid signals. |

Future integration: documentation first, engineering merge commit preserving ancestry; manually reconcile L-21/register conflict only under explicit integration authority. Verify exact resulting committed tree and reviewer evidence. No merge/tag/freeze/deployment/live run authorised. Before Gate A: clean tag-based validation, CDN byte-level verification of all 21 files, L-21/Criterion 7 UI disclosure, eligible fixture and live run, L-22/L-30 and remaining limitation dispositions, adopted protocol, custody/provider controls, final register acceptance and seven separate criteria determinations.


## D03 — Final bounded corrective mandate, 12 December 2026

**Authority:** Protocol Authority explicitly stated: “Authorise the final RC2-D03/E06/E07 bounded corrective mandate exactly as written, including the governance-control changes, historical reference preservation, five L-20 fixture supersessions and one bounded independent review. Documentation first, separate engineering commits. No integration, merge, freeze, tag, deployment or live run.”

Exact independently reviewed heads: PR #100 `dddc47941ab372fa7033e75db856f79a069ca107`, PR #101 `f3a80e5b1f4864795c7f3ba507911c85390a8f0e`; main `49648045cc647fbf06636ccc89447447169338d8`; immutable source `4ef27e91546aad3dd52db27e186233011c6f9230`. Both PASS documentary/engineering acceptance; integration CONDITIONAL; Gate A NOT READY. Reviewer reports clean npm ci, validate and build at both heads; not ChatGPT re-execution. Original two rounds and D02/E05 bounded review exhausted.

F-1 correct measurement before integration; F-3 D02 transcription confirmed accurate by PA; F-4 remediate L-20; F-5 extend PIN throughout preparation and integration (each 80% confidence). F-2 update PR title. E06 separate measures/UNKNOWN NOT ASSESSABLE/both thresholds, E07 authoritative counts + accurate conservative cues, combined mandate/separate commits/one review (each 80%). PA subsequently agreed explicit NOT APPLICABLE exclusion, unrounded comparisons, fixed single reason, completed Director contribution, remove Stress Test contribution (no separate confidence supplied). Final explicit PA decisions: keywords eighth, rescale to thirds, rename Stage Completeness (each 80%). Preserve historical reference fixture. These change the governance-control heuristic explicitly under Decision 7 condition 8; no validated assurance claim.

**D03 exact paths:** `docs/GATE_A_RC2_SCOPE_DECISIONS_2026-12-12.md`, `docs/GATE_A_RC2_PREPARATION.md`, `docs/LIMITATIONS_REGISTER.md`; PR #100/#101 descriptions and #101 title. F-1 registered L-33. Historical dashboard reference fixture and calibration exports unchanged; old metrics not directly comparable. Register conflicts including L-33 expected and reserved.

**E06 exact paths:** `App_FINAL.jsx`, `test/verify-signal-tally.js`, `docs/LIMITATIONS_REGISTER.md`. Execution completeness = completed non-failed outputs / active; valid, UNDEFINED and explicit NOT APPLICABLE completed, FAILED/PENDING not. Applicable directional coverage = valid PROCEED/CAUTION/HALT / (active minus explicit NOT APPLICABLE). Undefined/failed/pending remain denominator. Show counts including active/applicable/NA; zero denominator N/A. D3 unchanged. Stage Completeness = count of completed Director analysis present, META present, Chair present / 3; Stress Test excluded. UNKNOWN overrides as neutral NOT ASSESSABLE. Otherwise HIGH iff both coverage >=77%, stage >=75%, existing epistemic restriction satisfied; MEDIUM iff stage >=50%, else LOW. Compare unrounded values; display adequate precision. Label unvalidated heuristic, no validated traceability claim. Dashboard/export same counts/aggregate/level. Preserve other scores and classifier. Tests: 13 valid, 11 valid/2 undefined pass HIGH gates; 10/3, 9/4 undefined, 1/12 cannot HIGH; 9 valid/4 NA can HIGH; all undefined/NA/failed/pending/no active UNKNOWN NOT ASSESSABLE; positive tie MIXED; zero denominator N/A; 0/1/2/3 stage presence, stress output invariance, missing META/Chair no HIGH, Director+Stress only LOW absent UNKNOWN; epistemic gate, neutral UI, export parity and unrounded display. Actual browser verification separate. L-33 remains open.

**E07 exact paths:** `src/pipeline.js` trigger function/local helpers/existing call site only, `test/verify-pipeline.js`, `test/verify-limitation-fixtures.js`, `tests/fixtures/synthetic/limitations-l18-l21.json`, `docs/LIMITATIONS_REGISTER.md`. FULL unchanged. Conditional modes authoritative >=1 HALT or >=2 CAUTION, one CAUTION alone no. Named fields line anchored, bold/unbold Recommendation Signal with optional parenthetical qualifier, inline/immediate next value line, case-insensitive whole-word risk cues for conservative detection only. UNDEFINED with risk cue/conflicting field may trigger; legacy bold risk headings lexical polarity unverified; FAILED excluded. Confirm adverse Epistemic/Probe only from unambiguous named permitted verdict fields; consistent duplicates acceptable, contradictory not confirmed. Pass original Probe output, not findSignal result. Isolated adverse phrases remain lexical. No general negation claim. Fixed precedence FULL, confirmed HALT, confirmed CAUTION, adverse Epistemic, adverse Probe, ambiguous/conflicting Director fields, lexical cues (Director/Epistemic/Probe/Surface/Reality), decision keywords, none. Within category deterministic order. Single primary reason, not exhaustive inventory; keyword reason deliberately changes relative to historical order. Record actual matched source/cue, no false semantic finding. Preserve FULL and no-trigger exact reasons. Verify both modes, counts, positive/negative/ambiguous/conflicting/negated, Probe prose cannot mask actual adverse named verdict, precedence, failed exclusion, selected reason unchanged in actual pipeline ledger. Preserve existing trigger contract assertions unmodified. Express condition-4 authority to supersede only five L20 fixtures' known-defect assertions: L20-NEGATED-WEAK, L20-NEGATED-COMPROMISED, L20-EXTRACTOR-LOWERCASE, L20-EXTRACTOR-UNBOLDED, L20-EXTRACTOR-NEGATED-HEADING; original inputs/observations/baseline intact, separate prospective reasons. Conservative activation may remain true. Frequency excluded from evaluation, error rates unquantified. L-20 draft remediation pending review/PA disposition.

D03 first; separate E06/E07 commits; exact-path and assertion audit, existing CI validation/build; one additional bounded independent exact-head review with clean npm ci/validate/build. Any verdict and residual finding return to PA; no automatic correction/review cycle. No additional path, unrelated test relaxation, shared parser/classifier, pin, instruction, schema, provenance verifier, model or other control change. No integration/merge/freeze/tag/deployment/fixture registration/live model run/external transfer/Gate A determination. Seven criteria unchanged. Future separately authorised preparation must merge main into engineering, never rebase/squash/force-push/history rewrite; check immutable pin ancestry at exact reviewed head and after final merge before deleting branch. Preserve register histories including L-20/L-33; narrow resulting-head review needs separate authority.
