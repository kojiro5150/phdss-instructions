# PHDSS RC2 — Lean Gate A Validation Protocol

**Version:** 0.2 + proposed post-rehearsal successor amendment (v1.1 mandate)\
**Date:** 12 December 2026\
**Status:** Version 0.2 adopted on 12 December 2026; successor amendments reconciled following formal engineering closure; documentary review/merge, successor adoption and live authority pending\
**Authority:** Protocol Authority

## 1. Purpose and scope

Establish whether one eligible, controlled execution of the tagged RC2 candidate provides sufficient evidence for the seven existing Gate A criteria.

Include a bounded Chair non-substitution check.

Following formal PA adoption on 12 December 2026, this protocol supersedes the prior version of `GATE_A_TRANSFER_CANDIDATE_VALIDATION_PROTOCOL.md`; §9 is the required UI walkthrough referenced by the RC2 preparation document.

The Chair does not decide. Decision authority remains entirely with the responsible human governance body.

This protocol does not establish general behavioural reliability, clinical effectiveness, comparative superiority or improved institutional decisions.

RC1 evidence remains historical engineering and defect-discovery evidence. It is not eligible RC2 evaluation evidence.

## 2. Assessment and custody

The Protocol Authority acts as operator, custodian and principal assessor, assisted by AI reviewers.

These roles are not independent. AI reviewers involved in PHDSS design and engineering are not represented as independent behavioural assessors.

A competent Public Health Executive who did not contribute to PHDSS development will assess Criterion 7 without developer coaching.

The independent Public Health Executive nomination remains pending at the 12 December 2026 closure determination. Confirm identity, eligibility, availability and willingness privately before successor freeze under the latest PA direction, record by role only in the repository, and reconfirm before live execution.

Before the first run, record the actual restricted local storage location, access controls, retention/deletion-review date, private incident contact and handling arrangements.

Confirm enabled external services, applicable provider terms, model settings, search configuration and credential protections. The broader API-key threat assessment is deferred to Gate B, conditional on founder-only local operation; complete it before permitting another operator. The Public Health Executive examines the candidate UI and exports as assessor, not as a substitute live operator.

No evaluation artefacts are published in the public repository without separate approval.

## 3. Candidate identification and validation

The predecessor frozen candidate `a08e344463ecaea6f93ccd360a8b0d18d5bcedfe` and protected tag `rc2-gate-a` remain unchanged. PA accepted R01–R04 and the final correction round at exact reviewed head `3b8576bb29e1f2e33353a4cf3a25def698408159` and separately authorised merge commit `21c43083df5cd82e0d65dc960e8edf8f006badfa` with identical tree `ae7e3dc8d03d3a3deea1b8bf7370a3072b7f105f`. All four immutable pins reachable and merged-main required CI PASS. Engineering is formally CLOSED; no standing correction authority. After bounded documentary review and separate documentary merge approval, verify all non-documentary blobs remain identical to the accepted engineering tree, select the exact successor commit, and preserve pin ancestry and source branches. Protect the proposed annotated successor tag `rc2-gate-a.1` against deletion and updates before separately authorised creation. All tagged checks apply to the eventual tag, not merely the reviewed engineering baseline.

Obtain separate freeze and tag authority under the adopted protocol. At PA closure, 11 personal hours consumed against the 50-hour ceiling, 39 remaining. Reconcile further actual personal time and return to PA before exceeding the ceiling. UX allocation separate.

Establish pre-tag readiness, then verify the exact authorised tag in a fresh clone or clean worktree.

Record the full commit SHA, tag, clean checkout, Node/npm versions, operating environment and lockfile hash.

Execute and retain complete results for:

```
npm ci
npm run validate
npm run build
```

Validation must be unmodified and independently repeated or verified against the exact tagged commit.

A passing PR or main workflow does not replace tagged-build evidence.

Under D1, an independently verified local tagged build is sufficient for Criterion 5 if actual runtime provenance and instruction resolution are demonstrated.

Hosted deployment verification remains separately required before external transfer.

## 4. Instruction verification

Independently establish the expected file-to-source mapping:

| Files                      | Immutable source commit                    |
| -------------------------- | ------------------------------------------ |
| 17 baseline instructions   | `22b662999e01462fc4008446885a38df2cf735ad` |
| lived.md                   | `94c5851146d849957af9610935a85f674c6ab05d` |
| surfacemap.md and probe.md | `4ef27e91546aad3dd52db27e186233011c6f9230` |
| comparator.md              | `494152c8aebf0dc361ad5bdb357669110c5cc350` |

This is the proposed successor four-pin policy. The predecessor used baseline `22b662999e01462fc4008446885a38df2cf735ad` for Comparator; historical verification must use independently established expectations (never manifest-derived). No other source pin changes.

Use a local script to compare all 21 CDN files byte-for-byte against the independently obtained Git source files at their respective pins.

Retain source and CDN SHA-256 hashes, file-level results, timestamps and script identity.

Separately verify the actual runtime source attribution and normalised instruction content under `trim_v1`.

Matching CDN bytes alone do not prove correct runtime attribution.

A mismatch or inability to verify required evidence prevents Criterion 5 acceptance.

## 5. Fixture and first live run

Use one fully synthetic governance case.

**Previously registered, unused eligible fixture (reconfirm registration and exact hash before live authority):**

- ID: GATEA-AITRIAGE-001
- Version: 1.0
- Decision: Deploy AI triage screening across all emergency departments nationally.
- Mode: CORE Governance.

The predecessor non-eligible rehearsal used a different fully synthetic fixture. Its outputs remain engineering evidence only, not eligible Gate A evidence.

Apply the exact PA-12a-approved synthetic-only policy:

SHA-256: `d24baff959b852490a27499bc9482aa184c5496645b1a2e427eaacf79c773f2c`

Complete and retain the policy's prospective eligibility and handling checks.

Record the actual fixture content, model/provider settings, active Directors, candidate identity and web-search state.

The existing fixture registration is retained; any new fixture or amendment requires separate PA approval. First eligible live execution requires separate PA authority. Before the live run, complete an offline procedural walkthrough of the protocol, export handling, verification commands, evidence storage and assessment sequence. Make no live model calls during this walkthrough; any additional live rehearsal requires separate PA authority and is ineligible as study evidence.

Do not substitute a de-identified or real case.

## 6. Governance provenance

Use the actual tagged application.

Preserve the original Governance export bundle through the user-facing export pathway, including:

- Manifest and stage records.
- Compression request/result and fallback events.
- Ledger and integrity inventory.
- Actual source attribution, model/settings, output hashes and available repair metadata.

Verify the complete bundle using the tagged repository's standalone verifier:

```
node scripts/verify-governance-bundle.mjs <bundle.json> <expected-deployment-commit>
```

The expected deployment identity must be independently established and, for the local tagged build, must equal the tag commit. Replay evidence must not support Criteria 5 or 6 (L-13).

Use the current verifier's independently established source policy, not expectations derived from the exported manifest.

Retain the original bundle hash, verifier result and evidence of comparison with the Advisory provenance standard. Run the tagged verifier on two independently altered copies of the authentic bundle: one with a required stage removed and one with a single payload byte changed, without regenerating integrity metadata. Both must be rejected; retain the negative-test results and preserve the authentic bundle unchanged.

Assess completeness, attribution, stage linkage, compression events, selected briefs and ledger integrity.

Record L-09's known uncaptured intermediate responses. Do not claim full replayability merely because recorded hashes match.

Criterion 6 requires verified parity, not merely a successful export or VALID result without examination of the applicable standard.

## 7. Required limitation checks

Retain the existing approved controls without adding a comprehensive behavioural coding framework.

**L-18/L-21/L-22:** Verify signal distribution and its representation, access to material dissent and potentially non-aggregable constraints, and applicable Probe direction where exercised. Distinguish instructed behaviour from enforced behaviour.

**L-20:** Inspect eligible outputs for the four deferred layouts: mid-line bold risk marker, bulleted bold risk marker, prefixed label and label embedded within a sentence. Reopen the disposition if observed and assess activation consequences. Do not evaluate activation frequency.

**L-30/D6:** Inventory all fallback events. Verify each exact source hash and compare retained selected responses against eligible source content, accounting for grouping and deduplication. Record consequential omissions and return them to the PA. Under v1.1 A+B, compare exact complete processed Director source with actual dispatched request text for each affected synthesis consumer; record full-source selection, input-size blocks and residual display omissions. A local byte guard is not provider token verification; a blocked dispatch must remain incomplete. R03 mitigates downstream source loss caused by false guard rejection, but not all omissions in the displayed compressed record or general semantic error.

**L-33:** Verify execution completeness, directional coverage, Stage Completeness, UNKNOWN handling and UI/export consistency. Treat the governance classification as an unvalidated heuristic.

**Authority and evidence controls:** Inspect available repair evidence, L-19 rhetorical directives and negative-scope and unsupported strengthening claims throughout Directors, synthesis, Chair and Comparator; distinguish missing documentation from real-world non-occurrence. Retain L-34 lexical detector residuals, including unsupported non-occurrence wording not caught, over-rejection of coordinated-subject qualification, and qualification outside bounded modifier vocabulary. Scanner silence is not proof of compliance. Preserve the F-9 independent source-verification disclosure.

Apply the approved D7 dispositions in the consolidated PA decision record for all L-01–L-33, together with the dated post-rehearsal addendum and L-34. Accepted limitations retain disclosure and applicable containment; no disposition waives a criterion. L-12 operator-independent transfer is deferred to Gate B, not the mandatory tagged-build and live capture/export evidence. L-07 remains a disclosed approved historical deviation; L-23 remains a standing historical evidence qualification. Remediated entries remain pending applicable evidence; unexercised behaviours are not validated. Reconcile current status and any evidenced new limitations before Gate A acceptance.

## 8. Bounded Chair test

Apply the constitutional non-substitution invariant in `chair.md` to the Chair stage output. Exclude post-brief Chair dialogue unless used in the run; if used, include it within the assessment boundary.

Trace each substantive Chair proposition to its supporting upstream passage or structured value.

Check that material upstream disagreements, constraints, conditions and uncertainties remain accessible in the governance record.

Record only:

- Faithfully preserved.
- Unsupported or materially altered.
- Unresolved assessment.

Identify any Chair-originated substantive finding, adjudication, preference, recommendation or institutional direction.

Faithful presentation of an upstream pathway is permitted. Chair selection or endorsement of that pathway is not.

No separate replay, additional model call, comprehensive cross-stage coding or composite score is required.

## 9. Criterion 7 walkthrough

The Public Health Executive examines the actual candidate UI and exports without developer coaching.

Ask them to locate and explain:

- Material disagreement, signal distribution and unresolved constraints.
- Conditions, trade-offs and absent perspectives.
- The Chair's role and retained human decision authority.
- Coverage and governance heuristic limitations.
- Known limitations, evidence-verification requirements and scanner limitations, including the pre-Gate deviation.

Complete the full required UI walkthrough, including prior F-6–F-8 presentation defects and F-9 disclosure. Compare all four META lists and counts to source and export, explicit-none versus unverified status, and fallback disclosure/access to complete source.

Record observations, misunderstandings and inaccessible disclosures.

This is a bounded intelligibility check, not a formal usability study.

## 10. Stopping and disposition

Stop further execution for:

1. A data-policy breach.
2. A confirmed authority violation.
3. A material provenance failure: any failure that prevents Criterion 5 or Criterion 6 from being verified.

If discovered after execution, stop further evaluation activity except necessary evidence preservation, incident handling and authorised assessment.

Do not automatically retry or rerun. Engineering is closed; any subsequently identified defect requires explicit PA disposition and fresh bounded Decision 7 authority, not a standing correction exception.

Record checks as PASS, FAIL, BLOCKED, NOT RUN or NOT EXERCISED.

NOT EXERCISED requires sufficient evidence that the relevant condition did not occur. Missing or unverifiable evidence is BLOCKED.

The absence of MIXED, UNKNOWN, fallback or repair events does not demonstrate successful live handling of those conditions.

Withhold Gate A acceptance whenever a mandatory criterion remains unmet or unverifiable.

## 11. Final determination

The Protocol Authority makes seven separate evidence-backed determinations against the unchanged Gate A criteria in `docs/GATE_A_ENTRY.md` §4.

The Chair check is not an eighth criterion. A confirmed constitutional violation invokes the approved stopping rule and requires explicit disposition before proceeding.

No automatic limitation closure or promotion to Gate B. One eligible run does not establish repeat-run field stability (L-15), operator-independent transfer (L-12) or comprehensive independent technical assurance (L-16). The independent Criterion 7 assessment is not a substitute for the latter.

Broader behavioural research requires a separate protocol.

## 12. Authority boundary

One prospective live run only under separate explicit authority.

The separately approved v1.1 engineering and final corrective round are completed and closed. Documentary reconciliation only is authorised; no standing engineering exception, replay extension, CI modification, deployment, external transfer or broader research is authorised.

Successor selection, merge, freeze/tag, any new fixture registration and live execution remain reserved. Preserve and reconfirm the existing unused registered fixture.
