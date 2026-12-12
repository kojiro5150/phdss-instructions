# Gate A RC2 — Scope decisions, 12 December 2026

**Authority:** Sam, Protocol Authority; decisions approved in the ChatGPT working session on 12 December 2026. Recorded by ChatGPT (OpenAI) under separately authorised RC2-D01. This branch/PR is a draft documentary transcription, not independent review or gate acceptance.
**Baseline:** `49648045cc647fbf06636ccc89447447169338d8` (main). The seven criteria in GATE_A_ENTRY.md §4 are unchanged. RC1 remains closed NOT PASSED and ineligible as study data.

| Decision | Approved disposition |
|---|---|
| D1 | Independently verified local tagged build suffices for Gate A if actual runtime provenance and per-file instruction resolution are demonstrated. Separately verify hosted deployment before external transfer. Local evidence does not establish hosted behaviour. |
| D2 | Clean unmodified validation at exact tagged commit, independently repeated or verified. |
| D3 | Unique highest valid signal count → corresponding signal; positive tie for highest → MIXED; zero valid signals → UNKNOWN. MIXED examines competing pathways; UNKNOWN examines missing/unusable coverage. Preserve NOT APPLICABLE and undefined counts. Correct before RC2; check all downstream contracts. |
| D4 | Distinguish signal distribution, material disagreement and potentially non-aggregable constraints. Full distribution and substantive dissent/constraint examination must be accessible; no vote, veto or recommendation inferred from a count. Require additional implementation before RC2 only if current representation/disclosure is inadequate for Criterion 7; any such work separately scoped. |
| D5 | Register source-verified L-30 deterministic fallback truncation. Defer engineering to RC3 conditionally, subject to RC2 evidence and authority disposition. |
| D6 | Inspect all fallback events against exact hash-verified source and selected compressed response; record omissions and significance. No fallback in a complete inventory: NOT EXERCISED. Unverifiable evidence: BLOCKED. Escalate consequential loss against relevant gate criteria. |
| D15 | Use lockfile-enforced npm ci for RC2; defer CI workflow change unless local reproducibility exposes a material problem and separately authorised. |

**Implementation authorisations:** RC2-D01 documentation-only, exactly this file, LIMITATIONS_REGISTER.md and GATE_A_RC2_PREPARATION.md. RC2-E01 separate draft engineering PR for L-18 semantics and specified downstream/test compatibility, at the same baseline. No instruction-file or instruction-loader routing changes under E01: prepare minimal pin change proposal for separate authority. No L-30 engineering or new L-21 UI scope granted. Decision 7 applies, maximum two independent review rounds, no unapproved path expansion or weakening acceptance checks. Claude reviews the exact submitted head and evidence before any separately reserved merge decision.

**Outstanding scope decisions:** D7, D8, D9, D10, D11, D12, D13, D14 and D16. Formal validation-protocol adoption and actual custody/provider controls remain prerequisites for first eligible live run. Register completeness/accuracy and all seven gate determinations remain reserved. No candidate freeze, tag, deployment, fixture registration, live run, transfer or merge authorised.

**Evidence:** source and docs inspected at baseline; L-30 caps and source-hash capture verified in code, not exercised end-to-end. No validation evidence is created by this document.
