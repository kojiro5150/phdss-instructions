# PHDSS RC2 — Engineering Closure Record

**Date:** 12 December 2026\
**Status:** Engineering closed by PA on 12 December 2026; final documentary reconciliation pending separate review/merge\
**Engineering disposition:** COMPLETE AND CLOSED (E01–E08, R01–R04 and final correction round)\
**Gate A:** NOT READY

## 1. Engineering acceptance

RC2 corrective engineering E01–E08, controlled integration and exact-head review are complete.

PR #101 was merged into protected main following explicit Protocol Authority approval.

| Reference                    | Identity                                   |
| ---------------------------- | ------------------------------------------ |
| Previous main                | `885fbac73227d8744fb804f25144fa021d3264ff` |
| Reviewed engineering head    | `053061856958dfdebcc39ab82f1956b76808da7a` |
| Final merge commit           | `3768db04f9f097cc86a4b9562f88e860c29dada4` |
| Reviewed and merged tree     | `64d5e72fed72891dae39f835fa1b161f0cb19efc` |
| Immutable instruction source | `4ef27e91546aad3dd52db27e186233011c6f9230` |

Post-merge verification confirmed both expected parents, exact tree identity, instruction ancestry, all six documentary heads and retention of both historical branches.

The required validation check passed on the reviewed engineering head. The subsequent check on merged main was independently reported as passing.

## 2. Protection and authority

The Protocol Authority determined:

- Accept L-18 as OPEN: 80% confidence.
- Require technical protection before engineering merge: 80%.
- Required approvals: zero, 90%.
- Disable squash and rebase merging: 80%.
- Use API-based merge with exact expected engineering head and verified main: 80%.
- Proceed with protection preparation and read-only access inspection: 80%.

Owner-provided screenshots, inspected by ChatGPT (not Claude), evidenced the saved main protection rule, required pull requests, strict up-to-date requirement, prohibited bypass, force-push restrictions and deletion restrictions.

GitHub API checks confirmed required CI enforcement, protected main, merge-commit-only configuration and disabled automatic branch deletion.

The repository has no invited collaborators or deploy keys. ChatGPT and Claude retain write-capable application permissions.

Full protection details were not independently accessible through the connector. The Protocol Authority expressly accepted the documented residual risks before authorising the merge.

The authorised merge was completed without branch deletion or further engineering changes.

## 3. Interpretation

Engineering acceptance establishes that the reviewed implementation satisfies its specified engineering acceptance requirements.

It does not establish tagged candidate identity, actual live behavioural reliability, Governance provenance parity or Gate A passage.

The prior clean installation, validation and build results remain engineering evidence. Candidate validation must be repeated at the eventual tag because build provenance embeds the commit identity.

All open limitations retain their recorded status. The approved D7 dispositions are treatments for RC2, not automatic closures. Before freeze, reconcile only the five stale register status lines (L-18, L-20, L-31, L-32 and L-33) to reflect INT-R01 PASS and the PR #101 merge at `3768db0`, and record the approved D7 treatments. Preserve the existing INT-E01 current-position notes and dated history; L-14 and L-21 require no engineering-status change. See the consolidated PA decision record.

## 4. Transition determination

On 12 December 2026, the Protocol Authority approved:

- A lean Gate A evaluation plus the bounded Chair non-substitution test.
- One fully synthetic governance case.
- Personal custody with restricted local evidence storage.
- PA-led, AI-assisted assessment.
- A Public Health Executive independent of PHDSS development to assess Criterion 7, with individual nomination pending.
- Stopping for data-policy breach, confirmed authority violation or material provenance failure.
- Local byte verification of all 21 pinned instruction files.
- Deferral of broader behavioural research.

No new confidence figures were supplied for these determinations.

The subsequent PA approvals in this session accepted the bounded review corrections, scope determinations D7–D14 and D16 (D15 unchanged), and the individual D7 limitation treatments. They authorise documentation preparation only. The post-documentation commit is the proposed candidate, conditional on unchanged application and instruction files relative to the reviewed tree.

Further engineering requires a demonstrated material blocker and separate authority.

## 5. Execution boundary

This record does not authorise repository changes, candidate freeze, tag, deployment, fixture registration, live execution, external transfer, limitation closure or Gate A acceptance.


## 6. Post-rehearsal engineering reopening (12 December 2026)

Sections 1–5 preserve historical E01–E08 acceptance. After the non-eligible rehearsal, PA authorised bounded R01–R04 under mandate v1.1. The dedicated correction branch now contains the candidate corrections; **engineering acceptance is pending**, not inherited from E01–E08. The exact work-package identities are in the consolidated PA decision record. R01, R02 and R04 have targeted isolated checks only. R03 full-source routing, full clean install/validation/build, restricted replay, historical fixture identity, source ancestry and independent exact-head review must be verified before a separate merge decision. The fourth pin is Comparator-only at `494152c8aebf0dc361ad5bdb357669110c5cc350`. The original candidate/tag and rehearsal artefacts remain historical; no eligible evaluation or external transfer is authorised. Gate A NOT READY.


## 7. Final post-rehearsal engineering acceptance and closure (12 December 2026)

Section 6 preserves the earlier pending state and is superseded for engineering acceptance by this section. PA accepted PR #103 at 98% confidence and formally closed engineering at 95% confidence (Option 1).

The independent final review of PR #103 at `3b8576bb29e1f2e33353a4cf3a25def698408159` reported clean npm ci, unmodified npm run validate (all 42 steps) and npm run build, each exit 0, clean working tree, both actual Economics rejection cases now permitted by the revised guard, genuine-promotion and mixed-claim controls rejected, unchanged E06 test and historical dashboard fixture, and R01–R04 PASS. Raw independent local logs were not re-executed by ChatGPT. GitHub required check `validate-recovery-contract` directly verified successful on reviewed head (workflow 48964439058) and merged main (workflow 48964895947). Both reviewers confirmed exact merge parents `a08e344463ecaea6f93ccd360a8b0d18d5bcedfe` and `3b8576bb29e1f2e33353a4cf3a25def698408159`, tree `ae7e3dc8d03d3a3deea1b8bf7370a3072b7f105f`, all four pin commits reachable, original protected tag `rc2-gate-a` object `023dab2925074a8705d6284dcee7e6bda66a2791` unchanged and correction branch retained. Main `21c43083df5cd82e0d65dc960e8edf8f006badfa` is the accepted engineering baseline, not a frozen successor release.

L-34 retains the observed false negative (“No consultation took place”) and the independent final review's non-blocking over-rejections of qualified coordinated subjects (e.g. “should not treat the plan and the saving as established”) and modifiers outside the bounded vocabulary (e.g. “as an economically established finding”). The guard recognises named articles and up to two named modifiers; passing the tested cases is not semantic reliability. Under L-30, full processed Director source is selected on unusable compression for the five affected synthesis consumers, subject to the conservative local 500,000 serialized UTF-8 byte input guard. This mitigates downstream loss from false rejection but does not eliminate omissions in displayed compressed briefs, establish provider token accounting or prove semantic preservation. D6 remains mandatory, including source hashes, comparison with actual dispatched request text, residual display omissions, and explicit incomplete/blocked status when full-source dispatch is infeasible. Consequential defects return to PA.

No standing authority to reopen engineering. Any subsequent defect requires PA disposition and fresh bounded Decision 7 authority. Remaining work is assurance and validation, not engineering. The 50-hour personal-time ceiling has 11 hours consumed and 39 remaining at closure; UX is separate. Independent Public Health Executive assessor nomination remains pending and blocks successor freeze under the latest PA direction. Confirm role eligibility, availability and willingness privately; record by role only. Final documentary reconciliation requires separate review/merge before successor selection. The clean successor-tag installation/validation/build, all 21 source checks, live capture and independent assessment are still outstanding. No successor tagging, deployment, live execution, Gate A acceptance, limitation closure or transfer authorised. Gate A NOT READY.
