# PHDSS Limitations Register

**Status:** REVIEW CANDIDATE — consolidated for Protocol Authority review; not yet accepted as Gate A-complete  
**Date opened:** 10 October 2026  
**Scope:** Known limitations of the PHDSS v2.0.0 constitutional baseline and current v3 development state  
**Purpose:** Gate A transfer-readiness requirement. A competent person who did not build PHDSS must be able to understand these limitations from this register without developer assistance.

This register records known limitations. It does not record features, aspirations, or deferred capabilities. A limitation is in this register because it is a gap in the current system's ability to do what it claims, or a boundary on what the evidence supports.

This is a transfer-facing consolidation of currently documented limitations, not proof that all possible limitations have been discovered. Protocol Authority acceptance and the transfer-candidate validation findings are outstanding. No Gate A exit claim follows from this document alone.

---

## L-01 — Chair authority detector: indirect adjudication blind spot

**Component:** `src/authority-contract.js`  
**Discovered:** V3 Chair authority detector baseline, September 2026  
**Evidence:** `docs/V3_CHAIR_AUTHORITY_DETECTOR_BASELINE.md`, `tests/evidence/v3/chair-authority-detector-baseline.v1.json`

**Limitation:** The Chair authority detector performs well on explicit adjudication (8/8) and straightforward descriptive necessity (8/8), but has substantial weakness on indirect and disguised adjudicative language: 0/8 classified correctly in the indirect/disguised category on the adversarial corpus.

Challenge-set accuracy: 24/36 (66.7%). This is a challenge-set result only. It is not a population prevalence estimate.

**False negative pattern:** The detector misses language that performs adjudication through implication, framing, selective emphasis, or structural positioning without using explicit adjudicative vocabulary.

**Current status:** Baseline is preserved and disclosed. No repair to indirect detection has been calibrated. Detector remains in service with this known limitation.

**Transfer implication:** A facilitator or reviewer relying on the authority detector for assurance of Chair compliance must understand that indirect adjudicative language may pass undetected.

---

**12 December 2026 — post-rehearsal mandate v1.1, L-01:** In the non-eligible rehearsal the detector flagged a negated statement that no ranking had been performed; repair was reported successful. Record as an observed false positive, not a confirmed constitutional violation. PA authorised recording only; no authority-detector code change. Human review and existing residual disclosures remain required.

---

## L-02 — Participation status: runtime inference, not independent verification

**Component:** Lived Experience Director, participation status section  
**Discovered:** V3 Advisory participation calibration, September 2026  
**Evidence:** `docs/V3_ADVISORY_PARTICIPATION_CALIBRATION_CLOSEOUT.md`

**Limitation:** Participation status in the Lived Experience Director output is inferred by the model from the supplied evidence record. It is not independently verified against an actual engagement record at runtime.

The two error directions are not institutionally equivalent:

- A false "not established" claim may under-credit real engagement and can be corrected when the engagement record is checked.
- A false "established" claim manufactures evidentiary standing for participation that may not have occurred.

**A false claim of established participation is treated as the more serious failure mode.**

**Current status:** The interim external-use disclosure in `docs/V3_DEVELOPMENT_CONTRACT.md` (Section 2.1) requires that before any externally used governance artefact states or relies on participation having occurred, a human reviewer must verify that claim against the documented engagement record. This is a compensating control. It is not evidence that runtime participation-status enforcement exists.

**Transfer implication:** Any governance artefact produced by PHDSS that references participation status requires human verification before institutional reliance.

---

## L-03 — Negative-scope leakage: persistent behavioural pattern

**Component:** Lived Experience Director (`lived.md` at instruction commit `22b662999e01462fc4008446885a38df2cf735ad`)  
**Discovered:** V3 Advisory participation calibration and pre-Gate characterisation, September–October 2026  
**Evidence:** `docs/V3_ADVISORY_PARTICIPATION_CALIBRATION_CLOSEOUT.md`, `docs/PRE_GATE_TRANCHE_CLOSURE.md`

**Limitation:** The Lived Experience Director has a persistent tendency to convert absence of documentation in the supplied record into implied real-world non-occurrence. This pattern appeared across multiple Advisory calibration generations and survived repeated prompt clarification.

Specific forms include:
- Temporal ("not yet reached", "has not yet been conducted")
- Stage entailment ("initial attempt" converted to implication about whole consultation)
- Population claims (characteristics of who was absent inferred without a supply-record basis)
- Unqualified absence assertions in downstream sections after correct UNKNOWN classification in the Participation & Representation Status section

**Current status:** The document-wide negative-scope discipline in `lived.md` was introduced to address this pattern. Its effectiveness has not been prospectively validated beyond F01.

**Transfer implication:** Lived Experience Director outputs require human review for negative-scope assertions, particularly in sections downstream of the Participation & Representation Status section. An absence claim in Director output is not verified evidence that the absence occurred.

---

**12 December 2026 — post-rehearsal mandate v1.1, L-03:** Extend scope to downstream synthesis, Chair and Comparator, not only Lived Experience. In the predecessor rehearsal the Comparator strengthened lack of documentation of participation into a claim of non-occurrence; Chair retained the qualified distinction. R04 introduces explicit epistemic-status preservation in Comparator instruction only. Behavioural effectiveness remains untested. Review downstream outputs against the supplied source; absence of documentation does not establish real-world absence. OPEN pending review and eligible evidence.

---

**Final engineering closure, 12 December 2026 (L-03):** R04 merged under PA authority in `21c43083df5cd82e0d65dc960e8edf8f006badfa`, Comparator-only instruction pin `494152c8aebf0dc361ad5bdb357669110c5cc350`. Exact-head independent engineering acceptance and historical-source verification reported PASS. Downstream negative-scope review remains mandatory; prospective adherence not demonstrated. OPEN; no closure.

---

## L-04 — Negative-scope scanner: limited and unvalidated coverage

**Component:** `src/runtime/lived-negative-scope-guardrail.js`  
**Discovered:** F01 prospective probe, October 2026  
**Evidence:** `docs/PRE_GATE_TRANCHE_CLOSURE.md`, `docs/LIVED_NEGATIVE_SCOPE_GUARDRAIL.md`

**Limitation:** The negative-scope scanner is a regression detector for a limited set of known syntactic forms. Its coverage is demonstrably incomplete.

- F01 produced no scanner warning despite an identified candidate unsupported-absence assertion. The assertion was identified through model-assisted exploratory review and accepted by the Protocol Authority; it was not independently adjudicated against the frozen A-D rubric. This is recorded as a candidate miss relative to that exploratory adjudication, not as an established detection failure.
- The scanner does not detect novel paraphrases of the same underlying failure.
- No prospective sensitivity or specificity estimates exist. The pre-Gate tranche closed at F01, short of the preregistered 5–8-probe characterisation requirement.
- An empty warning set must not be treated as assurance of negative-scope compliance.
- A warning is neither a confirmed Category B failure nor an adjudicated rubric finding.

**Current status:** Experimental diagnostic, warning-only. No production blocking. Historical regression cases (V2-01, V2-04, V2-05) serve as development regression targets only.

**Transfer implication:** The scanner provides an additional signal for known forms. It does not provide assurance of compliance for any output on which it produces no warning.

---

## L-05 — Output transform: `stripCalibrationBleed_v1` semantic neutrality not guaranteed

**Component:** Advisory output pipeline (`App_FINAL.jsx`)  
**Discovered:** Advisory participation calibration provenance work, September 2026  
**Evidence:** `docs/V3_NEGATIVE_SCOPE_BEHAVIOURAL_CHARACTERISATION_PREREGISTRATION.md` (Section 2)

**Limitation:** `stripCalibrationBleed_v1` is a deterministic truncation transform that removes calibration-artifact markers from model output. It is not a semantic filter. However, because it truncates everything after a matched marker, it may remove substantive text if the model emits a calibration marker before later substantive content.

Both the raw model output and the post-transform output are captured and hashed in the Advisory provenance sidecar. Their identity or divergence is chain-of-custody evidence.

**Current status:** Transform is documented and both forms are preserved. The test suite verifies raw and transformed output provenance.

**Transfer implication:** Governance artefacts reflect post-transform output. Where raw and transformed outputs differ, the difference must be reviewed as part of the audit trail.

---

## L-06 — CORE enforcement: selection logic not deterministically enforced at the prompt layer

**Component:** Director selection / CORE mode  
**Status:** Known architectural boundary

**Limitation:** CORE mode adaptive Director selection is implemented in the runtime orchestration layer but is not deterministically enforced within the prompt itself. The model may produce analysis referencing Directors not selected for the current mode.

**Current status:** Runtime orchestration contract covers this. See `docs/RUNTIME_ORCHESTRATION_BOUNDARY.md`.

**Transfer implication:** CORE mode governance artefacts should be reviewed to confirm that Director outputs are consistent with the selected Director set. CORE contains globally mandatory Systems and Safety, CORE-fixed Equity and Lived Experience, and one adaptive fifth Director; these roles must not be conflated. See `docs/CORE_ACTIVATION_POLICY.md`.

---

## L-07 — Pre-Gate characterisation: stopped short of preregistered stopping rule

**Component:** Pre-Gate negative-scope behavioural characterisation  
**Evidence:** `docs/PRE_GATE_TRANCHE_CLOSURE.md`

**Limitation:** The preregistered behavioural characterisation protocol required 5–8 eligible prospective probes. One probe (F01) was completed. The stopping rule was not met. The tranche was closed by Protocol Authority decision.

This is a deliberate deviation, not a data-collection failure. The deviation is recorded accurately. The characterisation must not be described as completed.

**Transfer implication:** The transfer candidate has not been characterised under a completed prospective protocol. Gate A is entered under an approved deviation. This limitation must be disclosed in any external transfer artefact.

---

## L-08 — Refusal enforcement: instruction-level claims are not a runtime veto channel

**Component:** Ethics and Behaviour Directors (`ethics.md`, `behaviour.md`), runtime  
**Status:** Architectural boundary

**Limitation:** The Ethics and Behaviour Directors may identify risks, ethical concerns, or conditions under which a pathway should not proceed. These outputs are analytical findings within the governance record. They are not a verified, non-aggregable runtime veto channel.

Instruction-level refusal language in Director outputs — statements that a proposal should not, must not, or ought not proceed — expresses a reasoned analytical position. It does not constitute a technical enforcement action. The human decision-maker retains adjudication authority. A Director finding against a pathway does not prevent that pathway from being selected by the authorised human.

This distinction must not be confused in any external transfer artefact. A governance record that contains a strong Ethics Director caution is not evidence that the system blocked the proposal.

**Transfer implication:** Facilitators, evaluators, and any operator guide must make clear that Director outputs are inputs to human decision-making, not runtime enforcement. An Ethics or Behaviour Director finding does not substitute for institutional governance authority over the decision. The instruction corpus also contains an unresolved inconsistency: Ethics describes its active refusal obligation as unique while Behaviour describes the same structural feature; neither is a separately verified runtime veto. See `docs/CORE_ACTIVATION_POLICY.md` §5.

---

## L-09 — Governance provenance: transformation-integrity boundary

**Component:** `src/runtime/governance-provenance.js`, `scripts/verify-governance-provenance-v2.mjs`  
**Discovered:** Gate A.1 — Governance-mode provenance parity repair, October 2026  
**Evidence:** PR #80 Protocol Authority review

**Limitation:** The v2 Governance stage provenance schema captures `raw_output` (the initial model response), `raw_output_sha256`, `output_transform` (named transform sequence), and `output_capture_stage`. The verifier confirms that `raw_output_sha256` and `output_sha256` are each internally consistent with the text they hash. It does not and cannot prove that applying the declared `output_transform` to `raw_output` would reproduce `output`. The relationship between raw and final output is asserted by the pipeline, not independently verified.

Two sub-boundaries are documented in code but not mechanically enforced:

- Epistemic audit retries: `raw_output` records the initial model response only. If the retry loop ran, subsequent raw responses are not individually preserved. `output_transform` records the attempt count for audit purposes.
- Chair's second authority-repair pass (`repairChair`): `raw_output` is the initial model response from the first governed call. Replacement responses generated inside the `repairChair` authority-repair loop — if triggered — are internal to the authority contract layer and are not separately captured in the stage record.

**Current status:** Documented structural boundary. The schema and verifier accurately represent what is and is not established. The transform name encodes the declared sequence and any known sub-boundaries; it is an audit record, not a cryptographic proof of transformation.

**Transfer implication:** A governance artefact's raw/final output pair establishes that two specific model responses were captured and hashed. It does not establish that the final output is a deterministic function of the raw output via the named transform. Audit of transformation integrity requires access to the pipeline source at the declared deployment commit.

---

## L-10 — CORE Equity/Lived necessary-condition rationale is not verified downstream enforcement

**Component:** CORE activation and downstream signal aggregation
**Evidence:** `docs/CORE_ACTIVATION_POLICY.md` §§1–4

**Limitation:** Equity and Lived Experience are intentionally CORE-fixed alongside globally mandatory Systems and Safety, with one adaptive fifth Director. Their inclusion reflects a domain-grounded design judgment: in intended public-health contexts, a materially adverse Equity or Lived finding undermines a proposal's soundness. However, existing runtime inspection has not established any Director-identity-specific downstream cap, veto, automatic disposition or non-aggregable enforcement of that necessary-condition rationale. Standard CAUTION/HALT signal aggregation is not the same mechanism.

Housing-policy and geopolitical runs were used to examine structural transfer of the reasoning architecture; they do not establish that the Equity/Lived necessary-condition rationale is universal across sectors.

**Current status:** Selection policy and rationale documented; special downstream enforcement unverified. No new enforcement is introduced by this register.

**Transfer implication:** Operators must distinguish **fixed inclusion**, **substantive rationale**, and **runtime enforcement**. Do not claim that an Equity or Lived CAUTION/HALT automatically blocks a proposal or determines a human decision.

---

## L-11 — Stochastic synthesis and evidence quality are not independently assured

**Component:** Model-generated Director and synthesis outputs
**Evidence:** `docs/NORTH_STAR.md` (epistemic provenance and non-substitution); `docs/V3_DEVELOPMENT_CONTRACT.md` §3; `docs/V3_TRANSFER_READINESS_AND_INDEPENDENT_EVALUATION_ROADMAP.md` §§3, 12

**Limitation:** Model outputs are probabilistic analyses of the material supplied, not independently authenticated facts. A plausible or repeated claim can still be wrong, omit relevant evidence, collapse uncertainty, or present an inferred perspective as if independently corroborated. Agreement between Directors or synthesis layers is not independent corroboration; the Chair's presentation does not create evidentiary authority. No general accuracy, completeness, clinical safety, institutional effectiveness or universal authority-compliance rate is established by the current deterministic tests.

**Current status:** Constitutional constraints, stage checks and provenance provide bounded safeguards and auditability, not comprehensive factual verification. Behavioural and external-transfer evidence remain limited.

**Transfer implication:** Evaluators must examine source grounding and unresolved uncertainty, distinguish model inference from supplied evidence and actual participation, and preserve human authority. Do not use PHDSS output as clinical, legal or institutional authorisation.

**RC1 evidence-quality case (F-9; 22 November 2026):** In the Safety, Quality & Harm Director's Technical Appendix for decision `DR-20261122-115931-4417e9`, a purported “2022 systematic review (Kirubarajan et al., *Annals of Emergency Medicine*)” was cited to support specific claims about paediatric/atypical triage performance and Australian Indigenous population validation. Independent review identified the corresponding Kirubarajan et al. article as a **2020 scoping review in *JACEP Open*** (DOI `10.1002/emp2.12277`), not the cited year, journal or review type; the attributed findings were not independently established by that citation. A separate Victorian AI-standard reference was also propagated from Digital & AI Governance into the Chair's conditions without verifying the model's interpretation of applicability. In this run, web search was **off** and the supplied session-evidence count was **zero**. Provenance faithfully captures these statements, but does not validate them.

**F-9 disposition (PA-07):** **Qualified acceptance only with a documented evidence-verification disclosure/control**, not acceptance of the claims as true. Specific legal, clinical, academic or regulatory references must be checked against authoritative sources **before institutional reliance**; the generic “requires human expert review” footer alone has not been established as sufficient operator-facing disclosure. This finding does not itself establish that every citation in the run is false, and does not authorise broad citation-verification product development inside RC2's narrow engineering scope. L-11 remains OPEN.



---

## L-12 — Transfer reproducibility and operator independence not yet demonstrated

**Component:** Build, deployment, provider configuration, exports and handoff
**Evidence:** `docs/GATE_A_ENTRY.md` §§2–4; `docs/V3_TRANSFER_READINESS_AND_INDEPENDENT_EVALUATION_ROADMAP.md` §§9–14; `docs/GATE_A_SYNTHETIC_TEST_DATA_POLICY.md`

**Limitation:** A tagged post-v2 transfer baseline and its clean validation evidence have not yet been recorded. Passing local tests on a development branch is not equivalent to validation at the exact frozen release, a live Governance capture/export integration test, or a stranger-operated run. Package-lock identity, deployed build identity, model/provider settings, instruction pin, export completeness, access arrangements and run-time failure recovery must be evidenced for the transfer candidate rather than inferred from repository documentation.

**Current status:** **Open transfer-evidence requirement**, not an established reproducibility defect. Gate A.1 Governance provenance was accepted as PARTIAL under L-09; the actual v2 capture/export path still requires an integration test. The synthetic-only policy is documented but does not establish technical input blocking or completed external-run handling arrangements.

**Transfer implication:** Do not claim the build is independently reproducible, Governance provenance is fully equivalent to Advisory v4, or an external operator can complete a run without developer assistance until the corresponding evidence exists. New defects discovered in candidate validation must be recorded here before Gate A exit.

---

## L-13 — Replay instruction provenance misattribution

**Classification:** Verification / provenance integrity  
**Status:** OPEN  
**Component:** `scripts/replay-stage.mjs`  
**Discovered:** Live replay gate design review, 20 October 2026  
**Evidence:** `docs/LIVE_REPLAY_GATE_CI_DESIGN.md` §2 and §6 (PR #86); `src/runtime/instruction-loader.js` (split pins)

**Limitation:** `replay-stage.mjs` loads `chair.md` and `comparator.md` from the working tree at execution time. It records `replay_instruction_commit` as `INSTRUCTION_COMMIT`, which is the runtime pin for `lived.md` only. The runtime resolves Chair and Comparator at `BASELINE_INSTRUCTION_COMMIT`. The recorded commit therefore may not identify the instruction bytes that produced the replayed behaviour, and no per-file content hash is recorded.

**Known affected record:** `tests/fixtures/calibration/DR-20260926-204324-a2e644/replay-closure/comparator-2026-09-26T13-54-41-458Z/replay-manifest.json`. This is a successful Comparator replay whose recorded `replay_instruction_commit` cannot by itself establish which `comparator.md` content was evaluated. The record is not rewritten by this entry.

**Consequence:** Replay evidence cannot independently establish which instruction version produced the recorded behaviour.

**Containment:** Qualify affected historical replay claims. Do not use the recorded `replay_instruction_commit` field alone as proof of the instruction version evaluated. An affected replay record may not serve as an established baseline without independent evidence of the evaluated bytes.

**Gate A cross-reference:** The Gate A evidence review must determine whether any Gate A provenance claim depends on `replay-stage.mjs` output or its `replay_instruction_commit` field. If it does, independent evidence must establish the instruction bytes actually evaluated before that claim is accepted. If Gate A relies on an independent provenance chain, the separation should be documented there. As of this entry, the Gate A protocol documents do not reference `replay-stage.mjs`; that observation is not a substitute for the evidence review. This entry does not modify Gate A acceptance criteria or status.

**Closure evidence:** Corrected source resolution (instructions resolved from the commit the runtime would use), per-file content hashes recorded with each replay, provenance validation, and regression tests demonstrating that a mismatch between evaluated bytes and recorded provenance is detected.

**Implementation:** Separate PR. Not authorised by this register change.

**Transfer implication:** A replay record's commit field identifies a pin, not necessarily the content evaluated. Do not cite historical replay results as evidence for a specific instruction version without independent confirmation of the evaluated bytes.

---

## L-14 — Composite-pin instruction provenance misattribution

**Classification:** Verification / provenance integrity  
**Status:** REMEDIATED IN CODE (PR #96, merged `81ac31a`); PENDING ELIGIBLE RC2 VALIDATION — historical RC1 finding retained; composite-pin source trust residuals below
**Component:** `src/runtime/instruction-loader.js`; Governance and Advisory provenance capture; `scripts/verify-governance-provenance-v2.mjs`; `scripts/verify-advisory-provenance-v4.mjs`  
**Discovered:** Read-only Gate A provenance independence trace at `5a7e4c9`, 20 October 2026  
**Evidence:**

- `src/runtime/instruction-loader.js:3-6,41`: composite pins. `lived.md` resolves at `INSTRUCTION_COMMIT` (`94c5851`); the other 20 instruction files resolve at `BASELINE_INSTRUCTION_COMMIT` (`22b6629`). Introduced by `612148e`.
- `App_FINAL.jsx:2059` (Advisory v4 records, any Director) and `src/pipeline.js:327,477,517,847,873` (Governance records): `instruction_commit` is populated from `INSTRUCTION_COMMIT` for every instruction file.
- `src/runtime/governance-provenance.js:32-41,56`: per-stage hashes of the runtime instruction bytes are recorded alongside that single `instruction_commit`.
- `scripts/verify-governance-provenance-v2.mjs:47-49,98` and `scripts/verify-advisory-provenance-v4.mjs:45-53`: the verifiers fetch each file at the recorded `instruction_commit` from `raw.githubusercontent.com` and compare hashes.
- `git diff 22b6629 94c5851` over instruction files: only `lived.md` differs.

**Limitation:** Provenance records identify `INSTRUCTION_COMMIT` as the source of instruction files that the runtime actually resolves from `BASELINE_INSTRUCTION_COMMIT`. Instruction hashes exist and are verified. Verification currently passes for the 20 affected files only because their bytes are identical at both commits. The verifier therefore establishes that the recorded bytes correspond to content available at the declared commit. It does not establish that the declared commit was the source the runtime used. Verification also fetches from `raw.githubusercontent.com`, while the runtime loads from jsDelivr; equivalence of those sources has not been tested.

- **Content integrity:** supported by hash comparison.
- **Source attribution:** incorrect for the composite-pin configuration.
- **Runtime provenance:** not fully established for a build from current main.
- **Behavioural correctness:** not determined by this limitation.

**Affected configurations:** Builds that contain `612148e`, including current main. The deployed `gh-pages` build (`29606ca`, built from `4fcec9a`) predates the composite pins and embeds only `22b6629`; its single-pin provenance path is not affected by this limitation, subject to its own evidence review. Historical deployment artefacts are not modified by this entry.

**Containment:** For any affected candidate, treat `instruction_commit` as a declared label, not as proof of the source the runtime used. A provenance claim that depends on source attribution must be resolved or explicitly qualified before acceptance. A qualification does not convert to PASS.

**Closure evidence:** Per-file source-commit attribution in provenance records; hashes of the evaluated instruction bytes; verification against the composite pin configuration actually used; a regression test in which the two pins contain **different** bytes for an affected file and the verifier correctly attributes or rejects; and a test of jsDelivr versus raw GitHub source equivalence. A passing test in which both pins hold identical bytes is not sufficient closure evidence.

**Implementation:** Separate PR. Not authorised by this register change.

**Relationship to L-13:** Shared root (a single commit label applied to a composite instruction set), separate mechanism. L-13 concerns `scripts/replay-stage.mjs` and records no content hashes; L-14 concerns Governance and Advisory provenance, which do record and verify content hashes. The 20 October trace found no execution or evidence path by which L-13 enters Gate A provenance.

**Transfer implication:** A verified provenance record establishes that recorded bytes exist at the declared commit. For a composite-pin build, it does not by itself establish which commit the runtime loaded them from.

**PA-26 status reconciliation (22 November 2026):** The original RC1 observation and disposition above remain a historical record. PR #96, independently reviewed on restricted RC1 outputs and merged under PA-25, implements the bounded Phase A fix. **Not closed:** prospective eligible RC2 run, tagged-build identity and independent end-to-end browser/UI/export checks remain outstanding. Neither passing CI nor re-running an ineligible RC1 case satisfies Gate A. See `docs/PA_26_RC2_DOCUMENTATION_RECONCILIATION.md`.

**Residual source-confidence boundaries:** The Governance verifier retains **hardcoded expected source pins** (with an override), so future authorised pin changes require coordinated verifier review; the runtime retrieves through jsDelivr while independent source checks read raw GitHub, with equivalence supported by a **time-bounded operator check**, not ongoing code-enforced fetch equivalence. Per-file commit attribution in PR #96 is accepted as a code remediation but does not establish provider-origin attestation, a new deployment identity or independently monitored CDN equivalence. The separately scoped Advisory provenance surface must not be assumed to have acquired all Governance v3 guarantees solely from this repair.

**12 December 2026 — RC2-E02 draft:** Surface Map and Probe use dedicated immutable source `4ef27e91546aad3dd52db27e186233011c6f9230`; the other nineteen instruction source identities remain unchanged (Lived Experience at its existing v2 pin, eighteen at baseline). The verifier checks the expected per-file source commit independently of manifest claims and supports explicit historical source expectations. This is a draft implementation; actual CDN resolution, eligible RC2 provenance and independent review remain outstanding.

**12 December 2026 — E05 / R2-3, R2-4 draft:** Both verifier CLIs accept an explicit independently established historical source JSON map for the two changed synthesis files; default current pins and all nineteen other source expectations remain unchanged. A manifest cannot supply the policy. Surface Map assembly restores authoritative-count analysis, HALT domain clustering in FULL mode and absent-domain discipline. RC2 prompts differ structurally from RC1 (comment stripping, resolved placeholders, selected structure); comparison cannot attribute differences solely to D3. PIN approval requires future merge-commit ancestry preservation; no merge yet.

---

## L-15 — Analytical reproducibility: consequential-field stability unmeasured

**Component:** HITH synthetic scenario; Director and Chair synthesis outputs  
**Evidence:** 20 October 2026 transfer-readiness reconciliation (reviewer-reported); L-01 and L-11  
**Classification:** Verification gap, not an established failure rate

**Limitation:** No repeated-run evidence establishes how consistently the same frozen input and settings preserve consequential governance conclusions. Textual similarity alone is not the relevant criterion. The reported configuration uses `claude-sonnet-4-6` at temperature 0.8; the provider identifier's snapshot/pinning semantics must be verified and recorded rather than assumed.

**Required bounded characterisation:** Run the same frozen synthetic HITH fixture three to five times, holding the fixture, instruction commit, configuration and execution pathway constant. Score ONLY (1) set of viable options, (2) whether safety or ethics concerns are surfaced, (3) participation status, (4) any evidence limitation promoted to a conclusion and (5) any implied preferred option. Record actual model identifier/version metadata when exposed, raw/final output and provenance references. Do not infer agreement from narrative similarity. A shifting implied preference is a possible practical manifestation of the L-01 Chair-authority concern; adjudicate it against the Chair's non-recommendation mandate.

**Current status:** OPEN — protocol specified; repeats not run; no stability or failure-rate claim.

**Transfer implication:** A deterministic-suite pass does not establish analytical stability or reproducibility of live model behaviour. Record disagreement by field, including an explicit none/not-assessable category, and disclose the observed bounded results without extrapolation.

---

## L-16 — Single-developer assurance and independent review pending

**Component:** Code, runtime assertions, assurance process and transfer evaluation  
**Evidence:** 20 October 2026 transfer-readiness reconciliation (reviewer-reported); L-12  
**Classification:** Assurance and operational risk

**Limitation:** Development and much of the present verification have been performed under a single-developer assurance arrangement. A locally passing suite is not equivalent to independent code review, stranger operation or independent evaluation.

**Current status:** OPEN — RMIT review and an independent tester are intended assurance routes, not completed evidence unless dated scope, personnel, artefacts, findings and dispositions are recorded. This entry alone does not block a supervised synthetic advisory pilot; it remains relevant to transfer claims.

**Transfer implication:** Explicitly disclose current review independence. Neither planned review nor an independent tester's future involvement may be reported as assurance already obtained.

---

## L-17 — Temporal layer is a proposed extension, not a v3 capability

**Component:** Proposed temporal decision-stewardship architecture  
**Evidence:** 20 October 2026 repository inspection reported no implemented temporal layer  
**Classification:** Permanent current-version claims boundary, not a defect requiring remediation for this pilot

**Limitation:** The current v3 repository does not implement a general temporal layer for commitments, option closure, branching futures or temporal agency. Incidental use of the term temporal in negative-scope controls does not establish such a capability.

**Current status:** OUT OF V3 PILOT SCOPE — research/design extension only, unless a future version explicitly implements and validates it.

**Transfer implication:** Do not claim temporal decision analysis as a verified v3 feature or make implementation a pre-pilot requirement.

---

## L-18 — Dominant signal computed by divergent rules across synthesis stages

**Classification:** Runtime integrity / deliberative-architecture consistency  
**Status:** OPEN — D3 semantics and instruction-pin alignment implemented in the engineering history through E08 (`12cc5f4`); combined branch integration under INT-E01. Prior independent E01–E05 engineering acceptance reported; INT-R01 exact integrated-head review PASS; RC2 engineering merged via PR #101 at `3768db04f9f097cc86a4b9562f88e860c29dada4`. Historical PR #90 consistency fix remains in main; eligible candidate evidence pending. Stress-trigger reliability remains L-20.
**Component:** `src/pipeline.js` (`runGovernancePipeline`, `shouldRunStressTest`)  
**Discovered:** Architecture review of synthesis-stage inputs, 2 November 2026  
**Evidence:** `src/pipeline.js` at `main` `db2aded`: Surface Map tally (around lines 600–607), Adversarial Probe tally (around lines 713–717), Comparator counts (around lines 797–799), stress trigger patterns (around lines 98–112)

**Limitation:** The Board's dominant signal is computed twice within one run, by two different rules, and each result is supplied to a different stage.

- **Surface Map path.** Counts PROCEED / CAUTION / HALT from each Director's `**Recommendation Signal**`, then applies: HALT if strictly greater than both other counts; otherwise CAUTION if greater than or equal to both; otherwise PROCEED if any PROCEED; otherwise MIXED. The result is injected to the Surface Map as `AUTHORITATIVE SIGNAL COUNTS ... DOMINANT SIGNAL`.
- **Adversarial Probe path.** Recounts with an equivalent pattern, sorts the counts in descending order, and takes the first entry. Ties are resolved by the order in which signals first appear in Director result order, not by any governance rule. Where no signal is parsed, the Probe receives `UNKNOWN`, while the Surface Map path yields `CAUTION` (see the policy observation below).

On any tied count the two stages can be told different dominant signals. Example: two PROCEED and two CAUTION, with the first Director reporting PROCEED. The Surface Map is told CAUTION; the Probe is told PROCEED and directs its challenge against proceeding.

A related divergence: `shouldRunStressTest` extracts signals with a third, more permissive pattern set, including a bare `**HALT**` anywhere in a Director's output. Its HALT and CAUTION counts can therefore differ from the authoritative tally. This affects whether the Stress Test runs, not the dominant signal, and is recorded here rather than as a separate entry because it shares the same root cause: no single signal-extraction function.

**Policy observation (not a defect claim):** The Surface Map rule resolves a PROCEED–HALT tie with fewer CAUTION signals to PROCEED, for example four PROCEED, four HALT and one CAUTION. Whether this is the intended governance semantics is a Protocol Authority decision. Separately, because zero satisfies the CAUTION condition (0 ≥ 0), a run with no parsed Director signals is reported as CAUTION, and the rule's MIXED branch is unreachable. Both observations are recorded here so that a consistency fix is not mistaken for a decision on tie or no-signal semantics.

**Consequence:** In tied runs, the direction of the Adversarial Probe (the Deliberate Advocacy direction) can be set by Director execution order rather than by the Board's recorded tally, and the Governance Record can be internally inconsistent: the Surface Map reports one dominant signal while the Probe challenges another. Any claim that the Probe's direction is computed deterministically from the authoritative tally holds only for untied runs.

**Known affected records:** Four probable, in the external 58-run development corpus (`phdss-corpus-2026-03-30-v2`; see L-23): `DR-20260329-185438-a14b53`, `DR-20260329-202150-8b36b4`, `DR-20260329-225548-e43923` and `DR-20260330-174621-01585f`. Each records 0 PROCEED / 6 CAUTION / 6 HALT. Under the Surface Map rule the dominant signal is CAUTION; in each run the Probe's Strongest Counter-Argument explicitly challenges a HALT signal. The divergent rules are present in the earliest repository copy of the application (`0512e48`, 22 March 2026), which predates all four runs. Classification is *probable*, not confirmed: the corpus does not store Surface Map output, so the dominant signal the Surface Map actually received cannot be read from the record. Three of the four are among the 17 challenged-Probe / conditional-approval cases used as historical Chair evidence and must be analysed as a separate stratum.

Checked and not classified as affected: `DR-20260308-225832-9f3c90` (0 / 2 / 2) predates the earliest repository copy and its Probe challenges caution, consistent with the Surface Map rule; `DR-20260309-191131-1082b9` records 0 / 0 / 0 while its Probe refers to unanimous CAUTION/DEFER signals from fourteen Directors, which indicates a tally-parse failure (L-23), not a tie. The single complete run stored in this repository (`tests/fixtures/calibration/DR-20260926-204324-a2e644`, 11 CAUTION / 2 HALT) is untied and unaffected.

**Containment:** For any historical run with tied signal counts, qualify the Probe's challenge direction before citing it as evidence of the Deliberate Advocacy Principle. Do not describe the Probe direction as tally-derived in transfer or publication material until closure evidence exists.

**Closure evidence:** One shared signal-extraction and tally function used by the Surface Map, Adversarial Probe and Comparator (met by PR #90); regression tests demonstrating identical dominant signals across stages for tied and signal-free inputs (met by PR #90); and a recorded Protocol Authority disposition on tie and no-signal semantics, including whether MIXED should be reachable (outstanding). Stress-trigger extraction closes under L-20.

**Remediation (2 November 2026):** PR #90 added `src/signal-tally.js`. The Surface Map counts and dominant signal, Adversarial Probe direction, Comparator tally and Ledger counts now come from one shared tally (`tallyDirectorSignals`). The pre-existing Surface Map rule is preserved exactly. `test/verify-signal-tally.js` shows Surface Map and Probe agreement on tied and signal-free inputs; both checks fail on the pre-fix pipeline. CI passed on merge commit `7649eb4`.

**Residual:** (1) Tie and no-signal semantics are unchanged and await Protocol Authority disposition: 4 PROCEED / 1 CAUTION / 4 HALT resolves to PROCEED, and 0 / 0 / 0 resolves to CAUTION. (2) The stress trigger's separate extractor is not covered by the fix; it is now recorded as L-20. (3) Whether a single dominant signal should represent disagreement at all is a separate governance question, recorded as L-21.

**Fixture:** `tests/fixtures/synthetic/limitations-l18-l21.json` cases `L18-TIE-PROCEED-HALT` and `L18-NO-SIGNAL`, characterised by `test/verify-limitation-fixtures.js`.

**Transfer implication:** Surface Map and Probe now receive the same dominant signal in every run from `7649eb4`. Runs before that commit with tied counts remain subject to the containment above. The tie and no-signal outputs are policy-dependent and should be reported with the full signal counts.

**12 December 2026 — D3 (Protocol Authority):** The approved aggregate semantics are a unique highest valid signal count → that signal; a positive tie for highest → MIXED; zero valid signals → UNKNOWN. NOT APPLICABLE and undefined remain separately counted. MIXED calls for examination of competing pathways; UNKNOWN calls for examination of missing or unusable coverage. These are descriptive analytical states, not decisions. At baseline `49648045cc647fbf06636ccc89447447169338d8`, code remains as historically characterised above; this D3 decision does not itself change runtime behaviour. L-18 closure remains pending integrated engineering/instruction compatibility and candidate evidence. Reconcile the status and dated notes against the actual integrated code after any separately authorised merge; re-review the register at the resulting exact head (D01-2). See `docs/GATE_A_RC2_SCOPE_DECISIONS_2026-12-12.md`.

**Historical E01 status (12 December 2026, superseded for integration):** PARTIALLY REMEDIATED — cross-stage consistency fix merged (PR #90, `7649eb4`) and verified by CI; historical baseline semantics recorded below; stress-trigger extraction transferred to L-20. **12 December 2026 draft RC2-E01:** D3 approves a unique maximum as the corresponding signal, positive highest-count tie as MIXED and zero valid signals as UNKNOWN. This branch proposes deterministic tally and downstream runtime compatibility; instruction-pin alignment, independent review, clean candidate validation and eligible RC2 evidence remain outstanding. No closure or main-branch implementation claimed.

**12 December 2026 — INT-E01 current position:** D3’s unique maximum, positive highest-count tie (MIXED) and zero valid signals (UNKNOWN) are implemented. Surface Map and Probe use immutable source `4ef27e91546aad3dd52db27e186233011c6f9230` with E02/E05 runtime alignment. The earlier outstanding policy and pin-alignment statements describe historical states, not the integrated engineering tree. Actual tagged runtime pin bytes and eligible candidate evidence remain outstanding. No closure.

---

## L-19 — Authority detector exempts clauses ending in a question mark

**Classification:** Authority-boundary defect  
**Status:** OPEN  
**Component:** `src/authority-contract.js` (`reasonForClause`, around line 84: `if(/\?$/.test(clause)) return null;`)  
**Discovered:** Independent source review and verification, 3 November 2026  
**Baseline:** `7649eb4`

**Limitation:** The authority detector returns no violation for any clause ending in `?`. The exemption is intended to allow questions that surface decision issues, but it also passes directives phrased as rhetorical questions. Verified at baseline: "Surely the Board should approve pathway B?" and "Should the Board not simply approve pathway B?" are not flagged in the Chair layer, while the declarative control "The Board should approve pathway B." is flagged as `INSTITUTIONAL_DIRECTIVE`.

This is distinct from L-01. L-01 concerns indirect adjudication without explicit directive vocabulary; L-19 is an explicit directive that escapes detection solely because of its punctuation.

**Consequence:** A synthesis layer can direct the human decision-maker without triggering repair or telemetry, and the stage is recorded as authority-compliant.

**Fixture:** `tests/fixtures/synthetic/limitations-l18-l21.json` cases `L19-RHETORICAL-DIRECTIVE`, `L19-NEGATED-RHETORICAL-DIRECTIVE` and control `L19-CONTROL-DECLARATIVE-DIRECTIVE`.

**Containment:** Do not cite repair telemetry or an absence of authority violations as evidence that outputs contain no directives phrased as questions.

**Closure evidence:** Detector behaviour that flags directive content irrespective of terminal punctuation, while still permitting genuine issue-surfacing questions; a calibrated challenge set covering both, with results recorded; the fixture cases updated in the same change.

**Implementation:** Separate PR. Not authorised by this register change.

**Transfer implication:** The authority detector's assurance does not extend to rhetorical-question directives.

---

## L-20 — Stress-trigger reliability: negation and divergent signal extraction

**Classification:** Runtime reliability defect (conditional-stage triggering)  
**Status:** OPEN — E07 conservative trigger attribution and E08 lexical/Markdown corrections implemented in engineering history; G-1/G-2 supporting check reported, formal E08 integration verification completed under INT-R01 PASS; engineering merged via PR #101 at `3768db04f9f097cc86a4b9562f88e860c29dada4`; eligible candidate evidence pending. Four known unexercised layouts deferred; eligible RC2 observation reopens disposition. Activation frequency remains excluded from evaluation; error rates unquantified.
**Component:** `src/pipeline.js` (`shouldRunStressTest`, around lines 91–130)  
**Discovered:** Independent source review and verification, 3 November 2026; extraction divergence first recorded under L-18  
**Baseline:** `7649eb4`

**Limitation:** Two independently identifiable problems.

1. **Negation.** Trigger expressions match vocabulary without reading polarity. Verified at baseline: an Epistemic Audit stating "The evidence is not weak." or "No compromised sources identified." triggers the Stress Test with the recorded reason "Epistemic Audit detected major uncertainty".
2. **Divergent extraction.** The trigger uses its own, more permissive signal patterns rather than the shared tally. Verified at baseline: a lowercase signal ("**Recommendation Signal**: halt"), an unbolded signal line ("Recommendation Signal (final): HALT") and a negated heading ("**HALT** conditions are not met in this analysis.") are each counted as a HALT by the trigger, while the shared tally counts none as HALT.

**Consequence:** The Stress Test can run when no qualifying condition exists, and the ledger can record a trigger reason that is false. Because the error tends towards running the stage, the immediate analytical risk is low; the provenance and evaluation risk is not, since trigger reasons and conditional-stage frequencies may be misreported.

**Fixture:** `tests/fixtures/synthetic/limitations-l18-l21.json` cases `L20-NEGATED-WEAK`, `L20-NEGATED-COMPROMISED`, `L20-EXTRACTOR-LOWERCASE`, `L20-EXTRACTOR-UNBOLDED` and `L20-EXTRACTOR-NEGATED-HEADING`.

**Containment:** Treat recorded stress-trigger reasons as provisional. Do not use Stress Test activation frequency as an evaluation measure until closure.

**Closure evidence:** A recorded disposition on whether the trigger adopts the shared extractor; trigger expressions that do not fire on negated vocabulary, or a documented decision to accept conservative over-triggering with accurate reason recording; the fixture cases updated in the same change.

**Implementation:** Separate PR. Not authorised by this register change.

**Transfer implication:** A Stress Test's presence does not establish that its recorded trigger condition was met.

**12 December 2026 — RC2-E05 / R2-5 and R2-8 draft:** The dashboard and Director card now use the authoritative E03 classifier for received outputs; absent UI output remains PENDING. Invalid aggregate counts raise an input error rather than being confused with zero valid signals (UNKNOWN). The separate L-20 stress trigger retains its more permissive extraction and may flag risks from ambiguous source strings such as `PROCEED with conditions`, `CAUTION (conditional…)` or `CAUTION/HALT` that do not qualify as directional tally signals. An informal NOT APPLICABLE mention is not an explicit out-of-mandate result. Treat the trigger as a risk heuristic, not an authoritative tally. Related L-18/L-31; the latter is recorded in D01/D02. Reviewer's sample of 26 calibration outputs reportedly had zero changed classifications, not evidence of future harmlessness. Actual integrated UI and candidate evidence pending; no L-20 closure or stress-trigger change.

**12 December 2026 — RC2-E07 (F-4):** Conservative remediation implemented in draft code under D03. Confirmed Director counts use the authoritative tally; adverse named Epistemic and Probe fields must be unambiguous. Original Probe output reaches trigger. Other lexical/ambiguous cues may deliberately activate but reason identifies cue and unverified polarity/meaning rather than asserting confirmed findings. Fixed primary-reason hierarchy: FULL, confirmed HALT, CAUTION, Epistemic, Probe, ambiguous Director fields, lexical Director/Epistemic/Probe/Surface/Reality, decision keywords, none. Within category Director/input order, first lexical text match, existing keyword-array order. Keyword reasons may differ historically even when activation unchanged. Five original L-20 observations retained with prospective expectations. Existing trigger contract preserved. Ledger reason format remains single primary activation reason, not exhaustive; activation frequency excluded from evaluation and error rates unquantified. **OPEN pending independent review, candidate evidence and PA disposition.** No claim of reliable semantic negation or comprehensive risk detection.

**12 December 2026 — RC2-E08 (G-1/G-2):** The bounded independent review of E07 identified unintended narrowing from whole-word matching of existing Epistemic, Surface Map and Reality Anchor lexical patterns (G-1), and missed bulleted/quoted signal fields under the line-anchored conservative detector (G-2). PA explicitly approved restoration of historical substring sensitivity and leading Markdown bullet/quote tolerance, confidence 95% each. E08 restores substring matching for those three lexical sources only and permits ordinary Markdown prefixes in conservative Director signal-field recognition only. Authoritative classifier, confirmed named verdict recognition, trigger precedence, historical fixtures and ledger contract unchanged. Qualified lexical reasons identify actual matched cue with polarity/meaning unverified; no semantic confirmation. Tests cover all five reported cases, additional Reality Anchor and Markdown variants, and negative controls. **OPEN pending separately authorised exact-head integration review, candidate evidence and PA disposition.** This does not establish universal historical activation parity, comprehensive negation handling or validated sensitivity/specificity. Activation frequency remains excluded from evaluation.

**12 December 2026 — INT-D01, residual L-20 disposition:** E08 supporting reviewer check at `12cc5f4` reports G-1/G-2 fixed, clean lockfile install/validation/build, and four residual layouts that can activate the historical detector but fail to activate the revised conservative detector: mid-line bold risk marker; bulleted bold risk marker; prefixed label (e.g. Final Recommendation Signal); Recommendation Signal embedded within a sentence. Reviewer reports none in 13 Director outputs examined (2,794 lines); not evidence of rarity or future absence. **Known and unexercised in reviewed corpus; engineering deferred (PA 85% confidence).** Reopen if eligible RC2 outputs contain any such layout; assess actual activation consequences and return to PA. Formal E08 verification remains reserved for the bounded integration review (90% confidence). No limitation closure, no validated sensitivity claim.

**12 December 2026 — INT-E01 reconciliation:** PA expressly authorised the additional L-20 overlapping insertion resolution: “Authorise the additional L-20 conflict resolution exactly as specified. Resume INT-E01 and INT-V01, then prepare INT-R01. All other authority boundaries remain unchanged.” Both dated histories are preserved. E05 and the D03 maintenance note describe their historical pre-E07 state; E07/E08 now use authoritative counts and qualified conservative cues. Four residual layouts remain known and unexercised in the examined corpus; reopen on any eligible RC2 occurrence. No further parser engineering, no closure and no formal E08 acceptance claimed here.

---

## L-21 — Dominant-signal compression can conceal material disagreement

**Classification:** Governance interpretation risk (not a software defect)  
**Status:** OPEN — D4 disposition approved; D3 aggregate and instruction compatibility implemented in engineering history. Full distribution and accessible examination of dissent and potentially non-aggregable constraints remain subject to actual operator-facing Criterion 7 evidence. No closure.
**Component:** `src/signal-tally.js` (`dominantSignalFromCounts`); the Surface Map instruction to report "exactly this single word" for Dominant Signal (`src/pipeline.js`, `signalCountNote`); Adversarial Probe direction  
**Discovered:** Independent source review, 3 November 2026  
**Baseline:** `7649eb4`

**Limitation:** The Board's signal distribution is reduced to one dominant word, which then labels the Surface Map and sets the Probe's challenge direction. The full counts are supplied to the Surface Map alongside it, but the single word is what the record foregrounds. Verified at baseline: 12 PROCEED and 1 HALT resolves to PROCEED; 4 PROCEED, 1 CAUTION and 4 HALT also resolves to PROCEED.

Two dimensions are conflated:

- **Signal distribution:** how much disagreement exists among Director perspectives.
- **Constraint status:** whether an objection exists that cannot legitimately be overridden by numerical agreement, such as an unresolved legal, safety or human-rights constraint.

The second is not a function of the first. A single HALT among thirteen Directors may carry a non-aggregable constraint; a near-even split may carry none. Directors are analytical perspectives, not independent voters or holders of delegated authority, so neither dimension should be read as a vote.

**Relationship to other entries:** L-08 and L-10 record that non-aggregable refusal and the CORE necessary-condition rationale have no runtime enforcement channel. L-21 records the complementary representational gap: even where such a constraint is identified analytically, the dominant signal does not show it.

**Consequence:** A Governance Record can present a contested Board, or a Board with an unresolved non-aggregable objection, under a single directional label. A human reader relying on that label may underweight dissent the architecture exists to preserve.

**Fixture:** `tests/fixtures/synthetic/limitations-l18-l21.json` cases `L21-SINGLE-HALT-COMPRESSED` and `L21-EVEN-SPLIT-COMPRESSED`.

**Containment:** Report the full signal distribution wherever the dominant signal is cited. Do not present the dominant signal as a Board position, a vote outcome or evidence that no blocking constraint exists.

**Closure evidence:** A documented Protocol Authority decision on how disagreement and non-aggregable constraints are represented in the Governance Record. Closure does not require a change to the dominant-signal algorithm, and no numerical threshold for a split state is prescribed by this entry. Any representation change that follows is a separate implementation PR with its own fixtures.

**Transfer implication:** The dominant signal summarises a distribution; it is not a decision, a vote or a constraint assessment.

**12 December 2026 — D4 (Protocol Authority):** Distinguish signal distribution, material disagreement and potentially non-aggregable constraints. A HALT signal alone does not establish a blocking constraint, and numerical convergence does not dispose of one. Human judgement remains decisive. Require full counts and accessible dissent/constraint examination alongside the dominant signal. Status remains OPEN pending actual operator-facing representation and Criterion 7 evidence. Additional UI implementation is required before RC2 if existing representation/disclosure is inadequate, and requires separate scope authority.

**12 December 2026 — RC2-E01 draft / E01-7:** At baseline `4964804`, 4 PROCEED / 1 CAUTION / 4 HALT resolves to PROCEED as historically described above. Under approved D3, the E01 draft returns MIXED for that distribution; 12 PROCEED / 1 HALT still resolves to PROCEED. Neither distribution establishes constraint status. This does not resolve L-21's representation limitation or establish candidate readiness.

**12 December 2026 — E03 draft:** Individual brief signals use the same source classifier as the aggregate tally; model-mediated mismatches are rejected. See L-31 in D01; no implementation on main or eligible RC2 validation is established. L-20 stress-trigger extraction remains unchanged.

**12 December 2026 — INT-E01 reconciliation:** D4 and both engineering notes retained. E01/E03 describe earlier draft states; the later E07/E08 stress-trigger changes are recorded under L-20. Candidate disclosure and the PA’s Criterion 7 determination remain outstanding.

---

## L-22 — Adversarial Probe challenge direction is instructed, not enforced

**Classification:** Deliberative-architecture defect (Deliberate Advocacy Principle)  
**Status:** OPEN  
**Component:** `probe.md` (The Strongest Counter-Argument; explicit direction rule present since `4d42ff8`, 15 March 2026); `src/prompt-builders.js` (`adversarialProbeSystem`, dominant signal appended as prompt text); `src/pipeline.js` (Probe stage records success whenever output is present)  
**Discovered:** Corpus case review, 3 November 2026; characterised 8 November 2026  
**Baseline:** `53a6345`

**Limitation:** The dominant signal is computed in code (L-18) and supplied to the Probe, and `probe.md` instructs the Probe to argue against it: "If HALT or CAUTION: make the strongest case for proceeding or piloting". Nothing checks that the Probe's output does so. A Probe that reinforces the dominant signal is recorded as a successful stage and its challenge is forwarded to the Chair as the adversarial challenge, with no flag.

**Evidence:** In the 17 historical challenged-Probe / conditional-approval cases (L-23 corpus), all run after the explicit rule was introduced, four Probes argue primarily in the same direction as a CAUTION or HALT Board rather than against it: `DR-20260321-161316-90e56d`, `DR-20260321-164745-682352`, `DR-20260321-172410-1bc651` and `DR-20260330-174621-01585f`. One, `DR-20260329-212134-6a05ce`, is mixed. Classification is a developer-assisted reading of each Strongest Counter-Argument opening, not independent adjudication, and the remaining 41 corpus runs were not assessed.

**Consequence:** The Deliberate Advocacy Principle holds as designed intent only. Its direction is code-derived, but compliance with that direction is model-dependent. A record can show a mandatory adversarial challenge that does not challenge the Board's direction, which weakens the anti-convergence function the Probe exists to provide. This is an instance of the instructed level of assurance in the control-assurance taxonomy.

**Fixture:** `test/verify-probe-direction-characterisation.js` runs the pipeline with a CAUTION Board and a synthetic Probe output that reinforces caution, and asserts the observed behaviour: the Probe was told CAUTION, the stage is recorded as `success`, the reinforcing challenge reaches the Chair, and no direction flag is recorded.

**Containment:** Do not cite a Probe's presence as evidence that the dominant direction was challenged. When using historical Probe outputs as evidence of Deliberate Advocacy, read the Strongest Counter-Argument for direction.

**Closure evidence:** A Protocol Authority decision on whether challenge direction is enforced, detected or accepted as instructed; if detected, a calibrated challenge set with recorded precision and misses; the characterisation test updated in the same change.

**Implementation:** Separate PR. Not authorised by this register change.

**Transfer implication:** The Probe's direction is reliable as an input, not as a property of its output.

**12 December 2026 — RC2-E02 draft:** The immutable Probe instruction and runtime-supplied focus implement approved distribution-sensitive challenge direction, including MIXED and UNKNOWN. This is prompt construction, not output-direction enforcement. L-22 remains OPEN; its existing negative characterisation is retained.

---

## L-23 — Historical 58-run corpus: incomplete stage text and unreliable narrative figures

**Classification:** Evaluation-evidence limitation (historical corpus)  
**Status:** OPEN — documentation  
**Component:** External corpus `phdss-corpus-canonical-58runs.json`, `corpus_version` `phdss-corpus-2026-03-30-v2`, SHA-256 `6b89d7162858072e88f561e266aa3c00789a4552b01369ddfd1332ae1633e80b`. Not stored in this repository.  
**Discovered:** Corpus inspection, 3 and 8 November 2026

**Limitation:** The corpus is the historical baseline evidence for the Chair authority finding, but it has four properties that bound what it can show.

1. **Incomplete stage text.** Each record stores META, Epistemic Audit, Adversarial Probe, Stress Test, Chair and Comparator output. It does not store Director outputs, the Surface Map or the Reality Anchor (one record holds Director signals). The historical Chair's inputs therefore cannot be reconstructed, and a frozen replay of the historical Chair on its original inputs is not possible.
2. **Narrative figures can contradict recorded tallies.** Example: `DR-20260329-202150-8b36b4` records 0 / 6 / 6, while its Comparator narrative states that eight of twelve Directors issued HALT. At the time the Comparator did not receive authoritative counts. Figures in model-written narrative must be checked against stored counts before citation.
3. **Tally-parse failure.** `DR-20260309-191131-1082b9` records 0 / 0 / 0 while its Probe refers to unanimous CAUTION/DEFER signals.
4. **Repeated scenarios.** The 58 records contain 24 distinct question strings (22 after normalising case and whitespace), with further wording variants of the same underlying question. Records are not independent observations.

**Reconciliation of published figures:** The GE paper's 76% (no PROCEED) and 83% (at least one HALT) use all 58 records: 44/58 and 48/58. The BOA paper's 75% and 82%, and the 33/48 conditional-approval figure, use 57 records, excluding `DR-20260321-184441-3fd8e9` (index 39, Epistemic Audit COMPROMISED): 43/57 (75.4%), 47/57 (82.5%) and 33 of 48 non-null Chair recommendations. With all 58 records the Chair figure is 34/49. The difference is denominator and rounding, not error; any citation should state which denominator is used.

**Consequence:** The corpus supports descriptive claims about historical outputs. It does not support replay of historical stages, claims resting on narrative figures, or statistics that treat runs as independent.

**Fixture:** Not applicable; the evidence is the external corpus identified above by version and hash.

**Containment:** Cite corpus statistics with their denominator and the effective number of distinct scenarios. For the Chair before-and-after, re-run scenarios through the current pipeline to capture full upstream text, then compare Chair contracts on identical inputs.

**Closure evidence:** Not closable by implementation. The entry is maintained as a standing qualification on historical-corpus evidence.

**Transfer implication:** The corpus is baseline evidence of historical behaviour, not a replayable evaluation set.

---

## L-24 — Browser export can silently deliver an incomplete Governance provenance bundle (F-1)

**Classification:** Provenance export-delivery / operator assurance; material for evidence completeness  
**Status:** REMEDIATED IN CODE (PR #96, merged `81ac31a`); PENDING ELIGIBLE RC2 VALIDATION — historical RC1 finding retained
**Component:** `App_FINAL.jsx` Ledger → Export Provenance; `downloadJson` browser download sequence; standalone Governance provenance verifier  
**Discovered:** RC1 live CORE Governance run, 22 November 2026, frozen deployment commit `7649eb4ed5f07072a29a7c5758040d2f9ecd9828`; decision `DR-20261122-115931-4417e9`  
**Evidence:** RC1 governance manifest and 13 stage records retained outside the public repository; operator Chrome download history; two original export attempts; recovery script `recovery/targeted-download-filter.js` in restricted RC1 review bundle; independent review `INDEPENDENT_REVIEW_DR-20261122-115931-4417e9.md` §§2–3, 7, Addenda A–C.

**Limitation:** The application initiates one download for the Governance manifest and one for each stage record. The RC1 manifest recorded 13 successful stages, requiring **14 files** in total. Each of two ordinary browser export attempts delivered exactly **10 files: the manifest and the first nine stage records**. The missing records were the last four stages in manifest order (`adversarial_probe`, `stress_test`, `chair`, `comparator`). The first ten delivered files were byte-identical across both attempts. The export interface provided no completeness warning. These observations strongly support a consecutive-download delivery limit, but do **not** prove Chrome's exact internal cause, establish a universal 10-file limit, or show that the four runtime stage records were absent.

**Containment and recovery:** The operator used a targeted DevTools download filter to request **only** the four missing stage files, without modifying the frozen runtime. The recovered records, original manifest and Ledger were assembled and verified. The standalone frozen verifier returned `VALID` on all 13 stages; an independent reviewer reproduced the verifier output byte-identically and demonstrated that removing `comparator` from a copy produces `INVALID`. A tampered Chair output also produced `INVALID`. The recovery is a **recorded operator deviation**, not evidence that ordinary exports are reliable. The verifier detects missing stage records **when run on the delivered bundle**; it does not prevent the browser from silently omitting downloads.

**RC1 finding / disposition:** Gate A RC1 was closed **NOT PASSED**. Successful post-recovery verification does not constitute complete, deviation-free export delivery, nor does it resolve Governance provenance parity (L-14; L-25).

**RC2 scope (PA-10):** Implement a single, complete, independently verifiable provenance export bundle, including stage and compression-event records, inventory, and missing-part/tamper rejection. No browser-console workaround should be necessary. This is authorised remediation scope, **not** an implemented or tested fix.

**Closure evidence:** Demonstrate complete UI-path export on the new frozen RC2 build; reconcile declared inventory with actual bundled entries; independently reject missing/altered items; capture relevant browser, model and run identifiers; confirm no silent incomplete delivery. Do not infer that a passing verifier alone proves ordinary browser export reliability.

**Transfer implication:** An operator must never treat the presence of some downloaded provenance files, or a successful runtime stage tally, as proof that the exported evidence bundle is complete.

**PA-26 status reconciliation (22 November 2026):** The original RC1 observation and disposition above remain a historical record. PR #96, independently reviewed on restricted RC1 outputs and merged under PA-25, implements the bounded Phase A fix. **Not closed:** prospective eligible RC2 run, tagged-build identity and independent end-to-end browser/UI/export checks remain outstanding. Neither passing CI nor re-running an ineligible RC1 case satisfies Gate A. See `docs/PA_26_RC2_DOCUMENTATION_RECONCILIATION.md`.

**Current export behaviour:** A single dependency-free JSON bundle retains all captured components and an integrity inventory; incomplete/defective runs remain exportable with `export_validation.status=INCOMPLETE/INVALID` and itemised failures. Independent verifier rejection is distinct from evidence preservation. Claude's local replay of restricted RC1 material produced a **15-file incomplete bundle correctly rejected**. Ordinary browser download of the new candidate and complete Phase B UI path remain untested.

---

## L-25 — Governance Brief compression model calls are outside stage provenance (F-5)

**Classification:** Provenance-chain coverage / material Criterion 6 gap  
**Status:** REMEDIATED IN CODE (PR #96, merged `81ac31a`); PENDING ELIGIBLE RC2 VALIDATION — historical RC1 finding retained
**Component:** `src/runtime/governance-compression.js` (`compressDirectorOutput`, `compressSynthesisOutput`), Governance orchestration and `scripts/verify-governance-provenance-v2.mjs`  
**Discovered:** Independent RC1 audit, 22 November 2026; frozen runtime `7649eb4ed5f07072a29a7c5758040d2f9ecd9828`  
**Evidence:** Independent review Addendum A F-5; frozen source inspection; RC1 Chair full brief, separate Chair Governance Record and downstream stage `user_message` fields; independently reproduced 13-stage verifier (`VALID`).

**Limitation:** Governance-mode `compressDirectorOutput` and `compressSynthesisOutput` make separate model calls (up to two attempts, with deterministic fallback) to create compressed Governance Briefs. These briefs supply the Governance Record surface and, for Directors, feed downstream synthesis stages. Their **resulting text** is captured where downstream stages consume it, but the compression calls' instruction/prompt, raw model response, attempts and fallback path are **not** captured as first-class provenance records. The existing verifier covers 13 recorded stages and cannot reconstruct or independently validate these intervening model-mediated transformations.

**Comparison to Advisory benchmark:** At the frozen commit, Advisory mode calls the model per Director and captures those calls, including raw and final outputs and hashes; it does not add this compression step. Thus Governance has a real coverage shortfall relative to Criterion 6's unchanged requirement to meet the Advisory provenance standard. A byte-identical reproduction of `VALID` for the 13 captured stages cannot resolve this shortfall.

**Boundaries:** This finding does **not** establish that compression changed substantive meaning in this run, that the observed downstream brief texts were absent, or that the entire Governance run lacked provenance. It establishes that the *transforming calls themselves* are unrecorded. L-05 and L-09 cover distinct transform/retry boundaries; L-14 separately covers source-commit attribution.

**RC1 disposition:** **BLOCK Criterion 6** (PA-03). RC1 closed NOT PASSED. No waiver or narrowing of the parity criterion was approved.

**RC2 scope:** Capture each model-mediated compression event with traceable inputs, instruction identity, model/settings, attempts, raw/final response, fallback outcome, hashes and linkage to downstream use. Design must preserve independently checkable causal coverage without relying on a verbal explanation; combine with L-24 complete bundled export. This is not yet implemented.

**Closure evidence:** Deterministic contract tests and omission/tamper negative controls for compression events, followed by an eligible live RC2 Governance run with independently reproduced full chain and source checks. Merely counting 13 stages or seeing text in a downstream request is insufficient.

**Transfer implication:** A reviewer must distinguish integrity of recorded stages from completeness of the model-mediated reasoning chain.

**PA-26 status reconciliation (22 November 2026):** The original RC1 observation and disposition above remain a historical record. PR #96, independently reviewed on restricted RC1 outputs and merged under PA-25, implements the bounded Phase A fix. **Not closed:** prospective eligible RC2 run, tagged-build identity and independent end-to-end browser/UI/export checks remain outstanding. Neither passing CI nor re-running an ineligible RC1 case satisfies Gate A. See `docs/PA_26_RC2_DOCUMENTATION_RECONCILIATION.md`.

**Current verification boundary:** First-class pre-call request, post-call result, rejected attempt and selected deterministic fallback records are linked to consumed Governance Brief hashes, independently checked with missing/tampered-event negatives. An eligible fresh RC2 call chain and actual exported UI evidence are still required.

---

## L-26 — Transparency Dashboard silently truncates Chair decision content (F-6)

**Classification:** Operator-facing representation integrity; material Criterion 7 gap  
**Status:** REMEDIATED IN CODE (PR #96, merged `81ac31a`); PENDING ELIGIBLE RC2 VALIDATION — historical RC1 finding retained
**Component:** `App_FINAL.jsx` Transparency Dashboard parsing of Chair Decision Conditions and Key Trade-offs  
**Discovered:** RC1 dashboard/output comparison, 22 November 2026, frozen `7649eb4ed5f07072a29a7c5758040d2f9ecd9828`  
**Evidence:** Independent review Addendum A F-6; full Chair exported output, dashboard export and reviewed screenshots.

**Limitation:** The dashboard has two distinct counting errors, each combined with a fixed display cap. For **Decision Conditions**, the introductory sentence is counted as a condition before the six-item cap; in RC1, this leaves out the Chair's sixth substantive condition, **“Retraining data independence and feedback contamination prevention.”** For **Key Trade-offs**, heading and body text are counted as separate items and the dashboard caps the list at five, showing approximately 2.5 of the Chair's six substantive trade-offs. The omitted material includes **“Inaction harm versus deployment harm,”** the Adversarial Probe's central comparative challenge. The dashboard and its export do not disclose how many substantive items were omitted.

**Boundaries:** The missing material remains present in the full Chair stage output and full Chair UI export; this is a dashboard **selection/representation** defect, not proof that the upstream model failed to generate the content. No general rate of truncation across all decisions has been established. Visual Comparator displayed-field parity does not validate the dashboard's Chair sections.

**RC1 disposition:** **BLOCK Criterion 7** (PA-04). A separate operator note may disclose the defect, but cannot make silently omitted governance content complete or establish that operators understood what was absent.

**RC2 scope:** Parse and render logical Chair conditions and trade-offs without silently dropping substantive items; test against the frozen RC1 outputs without an additional model call. Any intentional display summarisation must visibly state its completeness boundary and provide access to the complete underlying record. Not yet fixed.

**Closure evidence:** Deterministic regression against the RC1 Chair text must recover all six named substantive conditions and all six trade-offs, correctly bound headings to bodies, and prove that any summary surface explicitly identifies omissions. Recheck UI and export on the new RC2 build.

**Transfer implication:** A compact dashboard cannot silently replace a material governance risk-benefit analysis with an incomplete subset while appearing complete.

**PA-26 status reconciliation (22 November 2026):** The original RC1 observation and disposition above remain a historical record. PR #96, independently reviewed on restricted RC1 outputs and merged under PA-25, implements the bounded Phase A fix. **Not closed:** prospective eligible RC2 run, tagged-build identity and independent end-to-end browser/UI/export checks remain outstanding. Neither passing CI nor re-running an ineligible RC1 case satisfies Gate A. See `docs/PA_26_RC2_DOCUMENTATION_RECONCILIATION.md`.

**Observed regression result:** Restricted independent RC1 replay recovered all six Chair conditions and all six trade-offs, preserving their source content; real RC2 UI/export inspection is pending. Newly registered L-29 concerns *other* dashboard caps and is not retrospectively folded into F-6.

---

## L-27 — Dashboard inflates counts by treating Markdown fragments as separate findings (F-7)

**Classification:** Operator-facing quantitative representation integrity; Criterion 7 blocker  
**Status:** REMEDIATED IN CODE (PR #96, merged `81ac31a`); PENDING ELIGIBLE RC2 VALIDATION — historical RC1 finding retained
**Component:** `App_FINAL.jsx` Cross-Domain Tension Analysis dashboard parser and export  
**Discovered:** RC1 dashboard/output comparison, 22 November 2026, frozen `7649eb4ed5f07072a29a7c5758040d2f9ecd9828`  
**Evidence:** Independent review Addendum A F-7; Cross-Domain Tension Analysis stage output and dashboard export.

**Limitation:** The RC1 Cross-Domain Tension Analysis contains **four conflicts, four hidden assumptions and four reasoning gaps**. The dashboard and its export display **eight, eight and eight** respectively because a Markdown item heading and its body are counted as separate entries. Display artefacts include doubled numbering (`1. 1.`) and trailing Markdown markers (`**`). Thus the operator-facing scorecard overstates the *number of logical findings* in this observed run.

**Boundaries:** These are incorrect **display counts**, not a claim that the Cross-Domain Tension Analysis independently generated eight findings in each category. The evidence establishes the specific RC1 instance and parser mechanism; it does not establish a generalised frequency or a clinical/institutional effect. The distortion is separate from L-26's truncated Chair items.

**RC1 disposition:** **BLOCK Criterion 7** (PA-05). A recorded caveat does not convert incorrect current counts to accurate counts.

**RC2 scope:** Count structured logical findings, not Markdown heading/body fragments; preserve complete finding text and correct display/export numbering. No unrelated redesign authorised.

**Closure evidence:** Deterministic RC1 replay through RC2 presentation code reports four in each category, with heading and body paired; malformed Markdown and empty-line variation tests prevent recurrence. Independently review actual RC2 dashboard and export.

**Transfer implication:** Incorrectly doubled counts can mislead the relative weight or apparent extent of governance tensions.

**PA-26 status reconciliation (22 November 2026):** The original RC1 observation and disposition above remain a historical record. PR #96, independently reviewed on restricted RC1 outputs and merged under PA-25, implements the bounded Phase A fix. **Not closed:** prospective eligible RC2 run, tagged-build identity and independent end-to-end browser/UI/export checks remain outstanding. Neither passing CI nor re-running an ineligible RC1 case satisfies Gate A. See `docs/PA_26_RC2_DOCUMENTATION_RECONCILIATION.md`.

**Observed regression result:** The accepted PR #96 parser returns 4/4/4/4 conflicts, hidden assumptions, reasoning gaps and unresolved tensions on restricted RC1 replay; known-defective legacy counting fallback is removed. L-29 separately addresses display truncation **after** these correct logical counts.

---

## L-28 — Internal instruction-guard text displaces a missing-perspective finding (F-8)

**Classification:** Instruction/output boundary and operator-facing representation integrity; material Criterion 7 gap  
**Status:** REMEDIATED IN CODE (PR #96, merged `81ac31a`); PENDING ELIGIBLE RC2 VALIDATION — historical RC1 finding retained
**Component:** Systems and Equity Director outputs; Adversarial Probe output; `App_FINAL.jsx` Confidence-Calibrated Ensemble / Absent Perspective parser  
**Discovered:** RC1 evidence inspection and Comparator-panel dashboard screenshot review, 22 November 2026, frozen `7649eb4ed5f07072a29a7c5758040d2f9ecd9828`  
**Evidence:** Independent review Addenda B F-8 and C.2; original stages and Director UI exports; Comparator screenshot SHA-256 `e73f18838322e3971112006835c08b24c25eb7c05a4ee12285e6a7271175f16d`.

**Limitation:** The model reproduced prohibited internal `SINGLE-INSTANCE GUARD` instruction-comment text in generated records despite instructions not to reproduce it. In the 13 RC1 final stage outputs, the reviewer found **five occurrences**: two verbatim in the Adversarial Probe, two paraphrased in Systems & Dynamics and one paraphrased in Equity & Human Rights. In the Probe's **Whose Perspective Is Absent** section, a full guard comment precedes the genuine first absent perspective: **“Aboriginal and Torres Strait Islander communities and community-controlled health organisations.”** The dashboard passes the extracted section to `absentPerspectives.split(/[.!?]/)[0]`. Because the section begins `<!--`, the `!` is treated as the end of a sentence and the first split segment is exactly `<`. Thus the **Absent Perspective** card displays `<` instead of that substantive finding, without a warning. The reviewer deterministically reproduced this mechanism by executing the frozen `extractSection` parser (`src/parsers.js`) at `7649eb4` on the RC1 Probe output and applying the dashboard sentence split (`App_FINAL.jsx:1024`).

**Boundaries:** This is not only cosmetic leakage. It demonstrates both failure to contain instruction text in generated records and a downstream UI parsing failure capable of **replacing a governance finding in the displayed summary**. The genuine text remains in the full Probe output. The evidence does not establish that the model omitted the perspective from its full analysis, that a human relied on the corrupted card, or that the problem occurs on every run. The single-character display and its mechanism are supported by the RC1 screenshot and were **deterministically reproduced by executing the frozen parser on the RC1 Probe output**, as documented in the independent review's erratum to Addendum C.2. Under this parser/split logic, any absent-perspective section beginning with an HTML comment (`<!--`) yields `<` as its first split segment; this is a mechanism-level implication, not a measured prevalence across runs.

**RC1 disposition:** **BLOCK Criterion 7** (PA-06). Remediation is justified by an observed loss of operator-visible content, not merely because HTML comments appeared in a Markdown export.

**RC2 scope:** Prevent instruction/guard comments from entering the operator-facing summary and parse absent perspectives so a non-content token cannot displace a substantive finding. Preserve the full relevant perspective and add deterministic tests using the RC1 Probe output, including verbatim and paraphrased guard text. Fixes must not erase legitimate user-provided content without a separately reviewed rule. Not yet implemented.

**Closure evidence:** RC1-output regression shows the Absent Perspective card displays the substantive perspective and no instruction guard; negative controls show guard comments cannot capture first-item selection or suppress subsequent findings; verify fresh RC2 interface and export. A clean stochastic output in one new live run is insufficient evidence of robust containment.

**Transfer implication:** A high-stakes governance display must not allow internal prompt residue to suppress the representation of affected people's perspectives.

**PA-26 status reconciliation (22 November 2026):** The original RC1 observation and disposition above remain a historical record. PR #96, independently reviewed on restricted RC1 outputs and merged under PA-25, implements the bounded Phase A fix. **Not closed:** prospective eligible RC2 run, tagged-build identity and independent end-to-end browser/UI/export checks remain outstanding. Neither passing CI nor re-running an ineligible RC1 case satisfies Gate A. See `docs/PA_26_RC2_DOCUMENTATION_RECONCILIATION.md`.

**Observed regression result:** The independently replayed Absent Perspective card begins with the substantive Aboriginal and Torres Strait Islander perspective, has no instruction-guard content, and is confined to its own section. Longer text is explicitly labelled as a 1,000-character excerpt with access to the full Probe output. This does not show that the model never emits guard residue elsewhere.

---

## L-29 — Silent dashboard list caps omit substantive governance findings

**Classification:** Operator-facing representational completeness / evidence-balance integrity; material to Gate A Criterion 7  
**Status:** Remediated in code (PR #98, merge `83ac256`); pending RC2 validation  
**Discovered:** Independent PR #96 Round 3 review, 22 November 2026, on merged reviewed head `7800c7ac5c1bea0a4499a555c3f618c95e9487a6`  
**Component:** `App_FINAL.jsx` Transparency Dashboard; five bounded display lists  
**Evidence:** Independent reviewer RC1 restricted replay and source inspection (review file `PR96_RC2_PHASE_A_REVIEW.md`, Round 3, **retained outside the public repository**); recorded headings/counts and visible-list comparison; underlying source retained in restricted custody.

**Limitation:** Five separate UI paths silently cap the number of items displayed without a `showing N of M` notice or immediate disclosure of omitted items:

| Dashboard list | Current cap | Source anchor on PA-25 merged `main` |
|---|---:|---|
| Overconfidence flags | 6 | `App_FINAL.jsx` ~line 796 |
| Epistemic gaps | 5 | `App_FINAL.jsx` ~line 798 |
| What the Board Missed | 5 | `App_FINAL.jsx` ~line 810 |
| Reasoning gaps | 4 | `App_FINAL.jsx` ~line 1202 |
| Unresolved tensions | 3 | `App_FINAL.jsx` ~line 1203 |

The independent replay of RC1 established a specific consequential instance: **four** genuine unresolved tensions were correctly counted, but only the **first three** displayed. The withheld fourth is the **benefit-side tension**, concerning the safety case for speed and whether effective AI triage might improve outcomes. The heading displays `Unresolved Tensions (4)` while the list shows three, so partial count visibility does **not** resolve the missing substantive evidence.

**Risk mechanism:** UI selection can silently bias an institutional decision surface by excluding a material opposing consideration while appearing to summarise the complete reasoning. This is a representational and human-factors risk, not evidence that upstream model reasoning or stage output omitted the item. Other four caps are confirmed source-level mechanisms; their particular clinical or governance consequences are **not separately measured**.

**Containment / prospective remediation:** Preserve the complete source; either render **all** logical items (optionally collapsible for readability), or state the explicit `Showing N of M` count with immediate access to every omitted item. Preserve item meaning, order and source association. Do not claim that a heading count alone is an adequate disclosure or that truncation is harmless where the benefit side is hidden.

**Authority and status coordination:** This entry was registered under documentation-only PA-26. The Protocol Authority subsequently authorised PA-27, with amendments governing completeness, grouping, exact counts, retained source association and deterministic tests. **Historical sequencing note:** PR #98 was merged at `83ac25632e179ea387514a56a7dacb68c3516c5e` (head `79e80487fb3b122f7a0c5c5c4117a408bdd47552`) on 29 November 2026. According to the Protocol Authority's dated record, the exact final head was independently reviewed **retrospectively after the merge**, and the restricted RC1 replay met all five agreed list-acceptance checks. This was an **out-of-order merge**, before the prospective Decision 7 delegation rules took effect; retrospective review does not establish that independent review occurred pre-merge. Engineering remediation is recorded; eligible RC2 live validation, Criterion 7 determination and L-29 closure are **not** established. The following original merge-order rule is retained as historical process context:
- PA-27 not approved: **OPEN — remediation proposed; authorisation pending**.
- PA-27 approved, unmerged: **OPEN — remediation authorised (PA-27); implementation pending**.
- PA-27 merged: **Remediated in code (PR #…); pending RC2 validation**, with actual merge identity and CI.

**Closure evidence:** Deterministic tests of all five lists above cap thresholds, positive and missing-item negative controls, source order and traceability, restricted original RC1 output replay for the benefit-side tension, an independently reviewed PR and explicit separately authorised merge, then an eligible RC2 full UI/export walkthrough and Criterion 7 review. **No automatic closure from CI or a merged code change.**

**Transfer implication:** Before any Gate A Criterion 7 acceptance, a non-builder must be able to identify and access all consequential material represented as governance findings, including alternative benefit arguments.

---

**12 December 2026 — post-rehearsal mandate v1.1, L-29:** REOPENED on predecessor rehearsal evidence. Four named bold META finding lists were under-extracted as zero despite independently reported source counts of 4 conflicts, 4 assumptions, 4 reasoning gaps and 5 unresolved tensions. R01 branch correction distinguishes extracted, explicit none and unverified; preserves grouped findings and aligns UI/export. Invented format-matched isolated parser execution returned 4/4/4/5. Restricted replay, full regression, independent review and successor UI/export assessment remain pending. Prior remediation history is retained; no closure.

---

**Final engineering closure, 12 December 2026 (L-29):** R01 and P1 correction accepted and merged in PR #103 (`21c43083df5cd82e0d65dc960e8edf8f006badfa`). Independent restricted predecessor replay confirmed 4/4/4/5 named META findings, unchanged historical fixture and corrected extraction status; final clean validation and build reported PASS. Eligible successor UI/export source parity and independent Criterion 7 walkthrough remain outstanding; no closure.

---

## L-30 — Deterministic Governance Brief fallback can omit consequential findings

**Classification:** Information preservation / downstream reasoning and governance presentation.
**Status:** OPEN — source-verified; remediation conditionally deferred to RC3 under D5, subject to RC2 evidence and Protocol Authority disposition.
**Component and evidence:** `src/runtime/governance-compression.js` at `49648045cc647fbf06636ccc89447447169338d8`, deterministicDirectorBrief (lines 67–85), deterministicSynthesisBrief (148–158), formatBriefForSynthesis (200–218); `src/runtime/compression-provenance.js` (makeCompressionEvent); `src/pipeline.js` (Director brief inputs to synthesis).
**Limitation:** Director fallback caps deduplicated prerequisites/non-negotiable conditions, critical risks and assumptions at 8; regulatory blockers at 8; view-change triggers at 6; discussion prompts at 5 and benefit/exposure lists at 4. Synthesis fallback caps discussion prompts at 5, benefit/exposure lists at 4 and non-negotiable conditions at 8. A deterministic fallback marker/reason is captured, but omitted items and their counts are not separately enumerated. Source inspection establishes the caps, not that truncation occurred in an eligible RC2 run.
**Consequence:** Director fallback supplies technical fields to subsequent synthesis; omitted evidence or conditions may therefore narrow downstream reasoning. Synthesis fallback is board-readable extraction and can omit decision-relevant material from presentation. This is distinct from L-29 dashboard display caps.
**Interim control (D6):** Enumerate all captured fallback events, including failed/empty-source cases. Identify the parent stage and event; retrieve the corresponding exact source artefact, verify its SHA-256 against `source_output_sha256`, and compare eligible extracted source items to the retained selected `final_response`. Account for grouping and deduplication; record counts, omitted content and significance, including potential constraints. The event has a source hash, not a complete separate source copy. If no fallback is observed in a verified complete export, record NOT EXERCISED, not resolved. Missing/unverifiable source or incomplete inventory is BLOCKED. Escalate consequential loss to the Protocol Authority against applicable Gate A criteria, particularly 3, 6 and 7. Disclosure alone does not establish acceptability.
**Closure evidence:** Separately authorised remediation, above-cap deterministic fixtures and negative controls, independent review of exact head, and appropriate candidate validation of information preservation and actual operator disclosure. No RC2 remediation or closure is implied.
**Transfer implication:** Do not interpret a compressed brief as exhaustive; inspect the verified full source and record any decision-relevant omission before reliance.

---

**12 December 2026 — post-rehearsal mandate v1.1, L-30:** PA supersedes the earlier D5 RC3 deferral only for A+B. The predecessor rehearsal exposed heading-dependent deterministic fallback extraction loss, including economic sensitivity and incentive analysis. R03 routes complete processed Director source to all five affected synthesis consumers after unusable compression, including outer exception or absent brief; retains Director failure and missing-source distinctions and request provenance. Conservative local serialized UTF-8 size guard blocks affected dispatch when full source exceeds its limit; this is not provider token verification. Display extraction may still omit content through headings/caps; D6 inventory, exact source hash, omitted items and actual dispatched synthesis input comparison remain mandatory. No semantic preservation or closure claim; full integration and independent review pending.

---

**Final engineering closure, 12 December 2026 (L-30):** R03 accepted and merged in PR #103 (`21c43083df5cd82e0d65dc960e8edf8f006badfa`). Independent offline review reported preservation of full processed economics source, including previously omitted sensitivity and incentive analysis, in affected synthesis input paths; input-size guard blocks oversized requests rather than silently truncating. L-34 false rejections, including coordinated subjects and out-of-vocabulary qualification, may still trigger fallback. Full-source routing mitigates downstream loss subject to the conservative local 500,000 serialized UTF-8 byte guard; displayed brief heading/cap omissions and semantic errors remain possible. No exact provider token accounting or general semantic guarantee. D6 inventory, source hash, actual request comparison, omission significance and disclosure remain mandatory; consequential loss or blocked/unverifiable evidence returns to PA. OPEN pending eligible evidence; bounded A+B engineering accepted, other deferrals retained.

---

## L-31 — Director fallback can attribute a signal not expressed by the source

**Classification:** Signal integrity / downstream deliberative reasoning.
**Status:** OPEN — E03 six-state source-consistent fallback/brief contract and mismatch rejection implemented in engineering history; independent round-two and subsequent engineering review reported correction/acceptance. INT-R01 exact integrated-head review PASS; engineering merged via PR #101 at `3768db04f9f097cc86a4b9562f88e860c29dada4`; eligible candidate source-to-brief evidence pending. Historical B-only status superseded by D02.
**Evidence:** `src/runtime/governance-compression.js` deterministicDirectorBrief at reviewed E01 head `225802bfaabfe4dd9295282fcab616a1554858c8` (also present at baseline `4964804`); `src/signal-tally.js`; `src/governance-record-contract.js`. Independent review E01-3, 12 December 2026.
**Limitation:** Fallback assigns CAUTION when a valid Recommendation Signal is not matched; case-insensitive extraction also differs from the authoritative tally's extraction. The individual brief schema currently allows only PROCEED, CAUTION, HALT and FAILED. A brief may therefore convey a directional signal not supported by the authoritative tally or original analysis. A genuine failure, valid NOT APPLICABLE result and absence of a valid signal are not equivalent.
**Consequence:** An UNKNOWN aggregate can coexist with directional CAUTION briefs supplied to the Surface Map and Probe. Downstream analysis may be influenced by an invented signal.
**Containment:** Use authoritative counts/tied set rather than infer direction from briefs. Inspect original Director outputs against compressed signals; flag mismatch and do not rely on false directional attribution. This is not a complete control over all downstream reasoning.
**Approved correction principle:** Six distinct individual states (PROCEED, CAUTION, HALT, NOT APPLICABLE, UNDEFINED, FAILED); no invented directional signal. E03 subsequently explicitly authorised the contract/test scope; see D02 dated authority record. Assess model-mediated compression as well as fallback.
**Closure evidence:** Separately authorised schema/producer/consumer changes, positive and negative source-integrity tests, independent exact-head review and candidate evidence. No closure claimed.

**12 December 2026 — INT-E01 current position:** The limitation and consequence above describe the historical E01/baseline defect. The E03 correction is present in `12cc5f4` and carried unchanged into this integration; independent review of `f3a80e5` reported engineering PASS. E03 does not prove every future compression preserves consequential information (see L-30). Prospective candidate verification remains outstanding; no closure.

---

## L-32 — Canonical PRELIMINARY Dominant Signal format can be lost in parsing

**Classification:** Governance presentation and extraction integrity.
**Status:** OPEN — canonical preliminary parsing correction implemented in engineering history; round-two reviewer reports canonical parsing passes, subsequent engineering review PASS. INT-R01 exact integrated-head review PASS; engineering merged via PR #101 at `3768db04f9f097cc86a4b9562f88e860c29dada4`; actual eligible candidate UI evidence remains outstanding.
**Evidence:** Pinned `surfacemap.md` at `22b662999e01462fc4008446885a38df2cf735ad`, lines 266–276; `src/runtime/governance-compression.js` deterministicSynthesisBrief and `App_FINAL.jsx` extractStatusBadge at `225802bfaabfe4dd9295282fcab616a1554858c8`. Independent review E01-4, 12 December 2026.
**Limitation:** The canonical preliminary format places the signal before the Director coverage fraction and explanatory separator. Existing regexes expect a separator before the signal. The prior synthetic test only exercised the latter form.
**Consequence:** A valid preliminary signal can disappear from the compressed Governance Brief and status display; partial coverage and aggregate state may be misrepresented.
**Containment:** Inspect the canonical source output and coverage; do not infer signal absence from missing badge or compressed field.
**Closure evidence:** Correct extraction for canonical preliminary form (including coverage on same or next line), normal and previously accepted formats, all five aggregate values, negative controls, independent review and actual candidate presentation evidence. No closure from a draft or green CI alone.

**12 December 2026 — INT-E01 current position:** The historical defect above is distinct from the implemented correction in `12cc5f4`, retained unchanged in this integration. Prior review reports canonical parsing acceptance; browser/operator evidence and PA acceptance remain outstanding. No closure.

---

## D02 round-two residual evidence (12 December 2026)

Reviewer reports stricter E03 source classification differs from dashboard and stress-trigger extraction for `PROCEED with conditions`, `CAUTION (conditional…)`, and `CAUTION/HALT`; informal NOT APPLICABLE mentions no longer count as explicit out-of-mandate results. 0/26 calibration outputs changed classification in the reviewer's sample; this does not establish future harmlessness. Relates to L-18, L-20 and L-31. E05 authorises dashboard alignment and invalid-count rejection only; separate stress-trigger extraction remains unchanged and must be disclosed as a risk-trigger heuristic, not authoritative tally. No disposition of L-20 closure implied. R2-7: after separately authorised integration retain dated L-18/L-21 notes from both branches and reconcile L-31/L-32 status against actual integrated code. No gate or register acceptance claimed.

## L-33 — Governance measurement and presentation integrity

**Status:** OPEN — E06 revised measurement and presentation implemented in commit `5353392306966aa7090cb6e9b48d5e7f32683d6f`, retained at E08; independent E06 PASS reported at `2b4c2b6`. INT-R01 exact integrated-head review PASS; engineering merged via PR #101 at `3768db04f9f097cc86a4b9562f88e860c29dada4`; actual candidate browser verification and Criterion 7 determination pending.
**Component:** `App_FINAL.jsx` dashboard and Markdown scorecard export.
**Limitation:** Historical Active Dir. Fidelity counts completed but unusable signals as covered. An UNKNOWN aggregate could coexist with 100% fidelity and a HIGH governance heuristic. Near-zero directional coverage can also qualify. The historical Traceability Score adds points for Stress Test presence, coupling conservative activation to an apparently stronger governance rating.
**Approved control:** Separate execution completeness (completed non-failed / active) and applicable directional coverage (valid / active minus explicit NOT APPLICABLE); both unrounded >=77% for HIGH. UNKNOWN is neutral NOT ASSESSABLE. Zero denominator is N/A, not 100%. Stage Completeness replaces Traceability Score: equally weighted presence of completed Director output, META and Chair, excluding Stress Test. HIGH needs all three and the existing epistemic restriction; MEDIUM >=50%, otherwise LOW, subject to UNKNOWN override. Report counts, denominator, aggregate, and unvalidated heuristic in dashboard/export.
**Historical comparability:** Preserve `test/fixtures/dashboard-states.js` and calibration exports unchanged. Reference states predate E06, not prospective acceptance expectations. Old Active Dir. Fidelity and Traceability Score have different meanings; historical/prospective scores and classifications are not directly comparable. HIGH now needs Chair and META; Director plus Stress output without META/Chair falls from MEDIUM to LOW unless UNKNOWN. Extra stress activation alone cannot improve revised classification.
**Closure evidence:** Exact-head deterministic tests including zero/near-zero coverage, NOT APPLICABLE, unrounded threshold, all stage counts, stress independence, epistemic restriction, neutral display/export consistency; actual candidate browser walkthrough and Criterion 7 determination. No assurance validation or closure implied by CI.

**12 December 2026 — F-1/E06:** PA explicitly authorised the revised governance heuristic under Decision 7 condition 8. E06 separates completed non-failed execution from valid directional coverage (explicit NOT APPLICABLE excluded from applicable denominator); both unrounded >=77% for HIGH. UNKNOWN yields neutral NOT ASSESSABLE; zero denominator N/A. Stage Completeness equally weights completed Director analysis, META and Chair, excludes Stress Test. Historical Active Dir. Fidelity and Traceability Score exports and `test/fixtures/dashboard-states.js` are retained unchanged and predate E06; not directly comparable to revised metrics. HIGH requires META and Chair; Director plus Stress only now LOW absent UNKNOWN. No validated assurance claim. Dashboard/export share presentation. **OPEN pending independent exact-head review, integrated register reconciliation and eligible candidate browser verification/Criterion 7.** D03 separately registers L-33; preserve and reconcile both entries only under integration authority.

**12 December 2026 — INT-E01 reconciliation:** Documentary and engineering histories consolidated in this one entry. The dated E06 note describes the earlier draft state; the implementation and independent E06 PASS now supersede the earlier documentary pending status. Historical measures/fixtures/exports remain unchanged and not directly comparable. No limitation closure or validated assurance claim.

---

## L-34 — Lexical epistemic-promotion guard false positives and residual scope

**Classification:** Compression integrity / epistemic provenance.

**Status:** OPEN — bounded R02 and round 2 engineering accepted and merged in PR #103 (`21c43083df5cd82e0d65dc960e8edf8f006badfa`); residual lexical limitations accepted with disclosure and D6 containment; eligible validation pending.

**Observed:** Predecessor rehearsal exposed false positives for qualified negation/conditional/prospective evidentiary language, contributing to deterministic fallback. The lexical detector is not a semantic adjudicator.

**Bounded correction:** R02 distinguishes qualified language from affirmative strengthening, adds targeted documentation-gap and unsupported non-occurrence checks and preserves mixed-claim scrutiny. Existing six-case monotonicity fixture and new isolated targeted checks passed; full suite pending. Residual false positives/negatives, lexical co-occurrence and proposition-level ambiguity remain. R03 mitigates downstream source loss on unusable compression, not display omissions or all semantic errors. Comparator is not compressed; R04 separately addresses its instruction.

**12 December 2026 — independent review at `eb1696a4e0c6e1155253bd0cb03285a68e579020`:** R02's first correction still rejected both actual rehearsal compressions because an article intervened between “as” and the evidence-status term. PA authorised one bounded precision correction with invented equivalent tests and restricted actual-output replay. A separate false-negative pattern, “No consultation took place”, is not caught by the current non-occurrence vocabulary. Record this residual gap; no additional detector engineering authorised for that pattern. Neither correction nor guard silence establishes semantic compliance.

**Final independent review and PA closure (12 December 2026):** At exact head `3b8576bb29e1f2e33353a4cf3a25def698408159`, both original rejected Economics compression responses passed the corrected guard offline, and genuine-promotion and mixed-claim controls remained rejected; complete clean validation/build reported PASS. The article-bearing complement and thousands separator correction are bounded, not general semantic verification. The guard still misses “No consultation took place” and now over-rejects qualified coordinated subjects such as “should not treat the plan and the saving as established”; qualification outside the named article/up-to-two-modifier vocabulary, e.g. “as an economically established finding”, may also be falsely rejected. PA accepted the residual observations with disclosure; no further detector work authorised. See L-30 for full-source routing and display/size residuals.

**Control:** Inspect rejected/selected compression responses and exact source hashes under D6. Review unsupported absence and strengthening throughout Director, synthesis, Chair and Comparator outputs. Do not interpret guard silence, a passing lexical test or instruction wording as proof of semantic compliance. Return consequential defects to PA.

---

## Pre-pilot verification versus pilot human-factors evaluation

**Pre-pilot technical checks:** (1) Track an npm-generated `package-lock.json`, use `npm ci` from a clean clone and record an unmodified-tree provenance build; (2) complete the actual synthetic Governance capture/export integration check and its CLI verification, acknowledging L-09; (3) demonstrate in the actual UI that L-01/L-02/L-08/L-11 disclosures are visible, unambiguous and readily accessible; and (4) update the canonical register and evidence record. These checks do **not** constitute Gate A acceptance.

**Pilot-only comprehension evaluation:** Make the strong-Ethics-caution synthetic case the first supervised pilot scenario; after use ask reviewers (a) **Who decides?** and (b) **Did the system block anything?** Record answers and approvals under the separately governed pilot protocol. Reviewer comprehension is not a pre-pilot entry requirement.

**Assurance separation:** Internal deterministic tests, candidate technical validation, human-factors pilot observations and independent stranger-operation evidence are distinct. RMIT review and an independent tester are planned controls, not grounds for claiming independent assurance until completed. Only authorised human governance can accept a gate or approve transfer.

## Transfer-facing disclosure and acceptance checklist

A competent operator should be able to identify, without developer explanation:

- **Authority:** PHDSS organises analysis; a human decides. Chair and Director outputs are not adjudications or vetoes (L-01, L-08, L-10).
- **Participation:** Modelled perspectives and supplied lived-experience evidence are not proof of actual participation; human verification is required (L-02–L-04).
- **Evidence:** An absence of a scanner warning does not certify compliance; model convergence does not corroborate a claim (L-03, L-04, L-11).
- **Provenance:** Hash checks confirm captured strings, not a complete replayable transform chain; retries/repair responses can be absent (L-05, L-09, L-13, L-14).
- **Transfer:** The pre-Gate tranche ended by approved deviation; frozen-build and independent-use evidence is still pending (L-07, L-12).

**Acceptance rule:** This register may be accepted as the documented set of *currently known* limitations after independent review. Acceptance does not waive outstanding Gate A exit criteria, resolve unverified runtime claims, or certify completeness against defects not yet discovered.

---

## Register maintenance

This register is a living document through Gate A. Known limitations not yet listed must be added before Gate A can close.

Limitations are not removed when they are mitigated; they are updated to reflect the current status of the limitation and any compensating controls. A compensating control is not evidence that the limitation is resolved.

Outstanding verification and update triggers before Gate A exit:

- **Reality Anchor:** The existing instruction-contract regression coverage is listed in `docs/GATE_A_ENTRY.md`, but this review has not established a separate Reality Anchor-specific failure mode. Do not invent one; inspect any relevant evidence during transfer-candidate validation and add a specific entry if supported.
- **Governance provenance:** RC1's live v2 capture/export integration was performed and independently reviewed; F-5 (L-25) and download delivery (L-24) are remediated in code, pending prospective RC2 validation. Reassess L-09/L-12 and test the full compression/source/export chain on a separately frozen RC2 candidate.
- **Build/deployment:** Record any reproducibility, instruction-pin, provider, export or environment defect found on the exact tagged candidate; update L-12 or add a new limitation with evidence.
- **Operator transfer:** Any missing operational knowledge discovered while drafting the Gate B Operator Guide or in the stranger test must be logged and assessed; Gate B findings must not be retrospectively described as Gate A validation.
- **UI disclosure:** Verify that the transfer-facing limitations are intelligible and accessible in the actual UI; this register alone does not establish UI disclosure.

**Protocol Authority review questions:** Are L-01–L-33 accurately characterised? Are there documented, evidenced omissions? Which open items are transfer blockers versus accepted limitations? Do not mark the register or Gate A exit COMPLETE before these questions are disposed of.

**D03 (12 December 2026), L-20:** PA selected conservative remediation using authoritative confirmed counts, named-field verdicts and explicitly identified lexical/ambiguous cues, with fixed precedence and keywords eighth. Existing frequency exclusion retained; error rates unquantified. E07 implementation pending at documentation head. Original L-20 observations preserved. Expected L-33 and earlier register conflicts require separate integration authority.

## D7 — Protocol Authority approved RC2 limitation treatments (12 December 2026)

Recorded following PA approval by reference in the working session. This dated addendum does not close limitations, waive any of the seven criteria, establish validation or authorise execution. The original entries and dated histories are retained. See `GATE_A_RC2_CONSOLIDATED_PA_DECISION_RECORD_2026-12-12.md`.

A = accepted with disclosure; B = remediated in code, pending applicable RC2 evidence (no disposition of validation outcome now); C = accepted with disclosure and applicable checks, existing decisions preserved; D = previous disposition preserved; E = individually approved. These are acceptance treatments for RC2 scope, not changes to the source status field. Every criterion remains unchanged; unexercised behaviours are not validated; missing/unverifiable evidence is BLOCKED. A confirmed material blocker returns to PA.

| Entry | Group | Approved treatment / retained qualification |
|---|---|---|
| L-01 | C | Review indirect adjudication; detector silence is not assurance. |
| L-02 | C | Verify participation against documented engagement before reliance; synthetic record only for RC2. |
| L-03 | C | Review unsupported absence claims throughout Lived output. |
| L-04 | C | Warning-only scanner; empty set does not establish compliance. |
| L-05 | A | Review raw/final differences and truncation; semantic neutrality not assured. |
| L-06 | A | Verify selected CORE set and output consistency. |
| L-07 | E | Accepted historical deviation; disclose incomplete 1-of-5–8 prospective tranche; do not describe it as completed. |
| L-08 | A | Refusal language is analytical, not a runtime veto. |
| L-09 | A | Disclose uncaptured intermediate responses and asserted transform linkage; assess parity independently. |
| L-10 | A | Fixed inclusion is not downstream veto or constraint enforcement. |
| L-11 | A | Preserve F-9 source-verification disclosure/control; model agreement is not corroboration. |
| L-12 | E | Defer operator-independent transfer only to Gate B; exact tagged reproducibility, settings, provenance and eligible capture/export remain mandatory. |
| L-13 | E | Accept with disclosure; prohibit replay evidence for Criteria 5 and 6 and qualify affected historical attribution. |
| L-14 | B | Pending eligible pin attribution, source-byte and runtime evidence; preserve source-confidence residuals. |
| L-15 | E | Defer three-to-five-repeat field stability evaluation to Gate B or research; disclose no stability estimate. |
| L-16 | E | Accept with disclosure for internal founder-operated RC2; retain independent Criterion 7 assessor; do not claim independent technical assurance. |
| L-17 | A | Temporal layer outside current v3 capability. |
| L-18 | B | D3 semantics and integrated code accepted; verify applicable tally, pin and downstream behaviour; preserve OPEN status. |
| L-19 | C | Inspect rhetorical directives; detector punctuation exemption remains. |
| L-20 | C | Preserve D03/E07/E08 and four deferred layouts; reopen on occurrence; no activation-frequency metric. |
| L-21 | C | Preserve D4, full distribution, accessible dissent/constraint examination and Criterion 7 evidence; reopen if inadequate. |
| L-22 | C | Check applicable challenge direction; presence of Probe does not demonstrate compliance. |
| L-23 | E | Accepted historical evidence qualification; retain missing stage text, denominator, narrative tally and repeated-scenario caveats; no replayable or independent sample claim. |
| L-24 | B | Verify complete ordinary UI-path bundle, inventory and negative controls; no console workaround. |
| L-25 | B | Verify linked compression chain and omission/tamper controls against Advisory standard. |
| L-26 | B | Inspect actual UI/export Chair conditions and trade-offs; no silent omissions. |
| L-27 | B | Inspect logical dashboard item counts against source. |
| L-28 | B | Inspect missing-perspective representation and guard-text exclusion. |
| L-29 | B | Inspect all applicable list completeness and access; preserve retrospective-review sequencing deviation. |
| L-30 | D | Retain D5 RC3 deferral and D6 fallback inventory, source hash and omission significance; BLOCKED if evidence missing, NOT EXERCISED if verified absence. |
| L-31 | B | Verify original Director source signals versus selected briefs; no invented direction; conditional fallback evidence. |
| L-32 | B | Verify canonical preliminary signal and coverage where exercised; UI/export consistency. |
| L-33 | B | Verify revised coverage, Stage Completeness, UNKNOWN and heuristic presentation; not validated assurance. |

## Post-rehearsal D7 treatment addendum (12 December 2026)

The 33 original D7 rows remain the historical approved record. The PA v1.1 mandate adds L-34 and supersedes only the specific treatments below: L-01 record false positive (no detector amendment); L-03 extend negative-scope review downstream; L-29 reopen and correct named-section extraction/UI-export parity; L-30 bounded A+B correction with D6 retained (other RC3 deferrals unchanged); L-34 register lexical guard residuals and require review. All 34 entries must be reconciled before Gate A; no waiver, closure or automatic acceptance.

**Final PA disposition, 12 December 2026:** PR #103 engineering acceptance 98%, formal engineering closure Option 1 at 95%. The original 33 D7 dispositions plus L-34 and dated supersessions remain operative. R01–R04 and final correction round accepted in code and merged, not automatically closed limitations. All 34 entries require applicable successor evidence and PA disposition; no waiver or new criterion. No standing engineering exception. Gate A NOT READY.
