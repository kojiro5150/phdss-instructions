# PHDSS RC2 — Engineering Closure Record

**Date:** 12 December 2026\
**Status:** Revised draft after bounded review; targeted verification pending\
**Engineering disposition:** COMPLETE\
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
