import assert from "node:assert/strict";
import fs from "node:fs";

import { DIRECTORS } from "../src/registry.js";
import { RUNTIME_CONTRACT, LEDGER_SCHEMA } from "../src/constants.js";
import { buildCoverageNote } from "../src/coverage.js";
import {
  buildEmbeddedDocs,
  buildSessionEvidence,
  buildWebNote,
  ctxBlocks,
  buildCoveragePreamble,
  OUTPUT_CALIBRATION_RULE,
  directorSystem,
  metaSystem,
  surfaceMapperSystem,
  realityAnchorSystem,
  stressSystem,
  chairSystem,
  chairDialogueSystem,
  epistemicAuditorSystem,
  adversarialProbeSystem,
  directorBriefSystem,
  lensComparatorSystem,
  comparatorJsonSystem,
} from "../src/prompt-builders.js";
import {
  promptBuilderExpected,
  promptBuilderFixture,
} from "./fixtures/prompt-builder-equivalence.js";

function fnv1a(str){
  let h=0x811c9dc5;
  for(let i=0;i<str.length;i++){
    h^=str.charCodeAt(i);
    h=Math.imul(h,0x01000193)>>>0;
  }
  return h.toString(16).padStart(8,"0");
}
function fingerprint(label,out){
  return {label,length:out.length,fnv1a:fnv1a(out)};
}

const f=promptBuilderFixture;
const active=f.activeIds.map(id=>DIRECTORS.find(d=>d.id===id));
const instructions=f.instructionValues;
const omittedForCalibration=DIRECTORS.slice(5).map(d=>d.label);

const actual=[
  fingerprint("buildEmbeddedDocs",buildEmbeddedDocs(f.entries)),
  fingerprint("buildSessionEvidence",buildSessionEvidence(f.session)),
  fingerprint("buildWebNoteTrusted",buildWebNote(true,false)),
  fingerprint("buildWebNotePublic",buildWebNote(false,true)),
  fingerprint("ctxBlocks",ctxBlocks(f.ctx)),
  fingerprint("buildCoveragePreambleCore",buildCoveragePreamble("CORE",active,DIRECTORS)),
  fingerprint("outputCalibrationCore",OUTPUT_CALIBRATION_RULE("CORE",5,13,"Systems & Dynamics",omittedForCalibration)),
  fingerprint("directorSystemInstruction",directorSystem(DIRECTORS[0],f.entries,true,f.ctx,false,f.session,"CORE",active,instructions)),
  fingerprint("metaSystem",metaSystem(f.entries,true,false,f.session,"CORE",active,instructions)),
  fingerprint("surfaceMapperSystem",surfaceMapperSystem("CORE",active,instructions)),
  fingerprint("realityAnchorSystem",realityAnchorSystem("CORE",active,instructions)),
  fingerprint("stressSystem",stressSystem(f.entries,true,false,f.session,"CORE",active,instructions)),
  fingerprint("chairSystemPartial",chairSystem(f.entries,true,false,f.session,"CORE",active,["Safety, Quality & Harm"],instructions)),
  fingerprint("chairDialogueSystem",chairDialogueSystem(f.entries,"Decision X","Director Summary","Meta","Stress","Chair")),
  fingerprint("epistemicAuditorSystem",epistemicAuditorSystem("CORE",active,instructions)),
  fingerprint("adversarialProbeSystem",adversarialProbeSystem("CAUTION","CORE",active,instructions)),
  fingerprint("directorBriefSystem",directorBriefSystem(DIRECTORS[0],f.entries,true,false,f.session,f.ctx,instructions)),
  fingerprint("lensComparatorSystem",lensComparatorSystem(DIRECTORS[0],DIRECTORS[1],f.entries,true,false,f.session,f.ctx,instructions)),
  fingerprint("comparatorJsonSystem",comparatorJsonSystem("DR-TEST","Synthetic signal",[{label:"Systems & Dynamics",output:"Output A"}],"CORE",active,"Chair output",instructions,0,4,1)),
];

assert.deepStrictEqual(actual,promptBuilderExpected);
// E02: verify the actual pinned file bytes and assembled prompts, while
// retaining all pre-existing prompt-builder fingerprint checks above.
const {createHash}=await import("node:crypto");
const pinnedFiles={surfacemap:"b38fbfaf332d5fb14a2f9c3a5679b5a1dd69fe9c",probe:"2239409bf00337a3c6bcc57e7db08191aa898356"};
const pinned={};
for(const [key,expected] of Object.entries(pinnedFiles)){
  const bytes=fs.readFileSync(key+".md");
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  assert.equal(blob,expected,"immutable E02 bytes for "+key);
  pinned[key]=bytes.toString("utf8").trim();
}
const tally=(proceed,caution,halt)=>({proceed,caution,halt,notApplicable:0,undefinedCount:0,total:proceed+caution+halt});
const cases=[
  ["PROCEED",tally(3,1,0),"Examine risks of proceeding."],
  ["CAUTION",tally(0,3,1),"Examine harms of inaction."],
  ["HALT",tally(0,1,3),"Examine harms of inaction."],
  ["MIXED",tally(0,2,2),"Examine harms of inaction and distinguish conditional action from rejection."],
  ["MIXED",tally(4,1,4),"Challenge the strongest assumptions supporting each tied pathway, including harms of action and inaction."],
  ["MIXED",tally(2,2,0),"Challenge the strongest assumptions supporting each tied pathway, including harms of action and inaction."],
  ["MIXED",tally(2,2,2),"Examine all competing pathways, including harms of action and inaction, and challenge the strongest assumptions supporting each tied pathway."],
  ["UNKNOWN",tally(0,0,0),"Examine missing or unusable analytical coverage. Do not infer a direction; preserve the human decision boundary."]
];
for(const mode of ["CORE","FULL","CHAIR_SPECIFIED"]){
  const dirs=mode==="FULL"?DIRECTORS:active;
  for(const [signal,counts,focus] of cases){
    const surface=surfaceMapperSystem(mode,dirs,pinned,signal);
    const probe=adversarialProbeSystem(signal,mode,dirs,pinned,counts);
    assert.ok(!surface.includes("{ACTIVE_STRUCTURE}"));
    assert.ok(!probe.includes("{DOMINANT_SIGNAL}")&&!probe.includes("{CHALLENGE_FOCUS}"));
    assert.ok(!surface.includes("D3 RUNTIME SIGNAL CONTRACT")&&!probe.includes("D3 RUNTIME SIGNAL CONTRACT"));
    assert.doesNotMatch(surface,/PROCEED \/ CAUTION \/ HALT \/ MIXED\]/);
    assert.match(surface,/PROCEED \/ CAUTION \/ HALT \/ MIXED \/ UNKNOWN/);
    assert.match(surface,/positive tie for the highest valid signal count/);
    assert.match(surface,/zero valid parsed\s+Director signals/);
    assert.ok(surface.includes("Aggregate supplied: "+signal+"."));
    assert.match(surface,/SIGNAL ANALYSIS INSTRUCTIONS \(authoritative distribution\)/);
    assert.match(surface,/Report and interpret the supplied exact counts; never recount from compressed briefs/);
    assert.match(surface,/Do not infer or project signals for absent Directors or UNDEFINED results/);
    assert.match(surface,/Distinguish numerical convergence from material disagreement and potentially non-aggregable constraints/);
    assert.match(surface,/governance-consequential Director signals/);
    if(mode==="FULL")assert.match(surface,/Note whether HALT signals cluster in a single domain type or span diverse domains/);
    else assert.doesNotMatch(surface,/Note whether HALT signals cluster in a single domain type or span diverse domains/);
    assert.equal((surface.match(/\*\*Landscape Summary\*\*/g)||[]).length,1);
    assert.equal(surface.includes("**Signal Tally**"),mode==="FULL");
    assert.ok(probe.includes("The Board's dominant signal is: "+signal+"\n"));
    assert.ok(probe.includes("Authoritative challenge focus: "+focus+"\n"));
    assert.ok(probe.includes(counts.proceed+" PROCEED / "+counts.caution+" CAUTION / "+counts.halt+" HALT"));
    const leaders=Math.max(counts.proceed,counts.caution,counts.halt);
    const tied=leaders?[["PROCEED",counts.proceed],["CAUTION",counts.caution],["HALT",counts.halt]].filter(x=>x[1]===leaders).map(x=>x[0]).join(", "):"NONE";
    assert.ok(probe.includes("HIGHEST VALID SIGNAL SET: "+tied+"."));
  }
}
const partialFull=surfaceMapperSystem("FULL",active,pinned,"UNKNOWN");
assert.match(partialFull,/FULL coverage is partial; apply the PRELIMINARY format/);
assert.ok(!partialFull.includes("**Signal Tally**"));
assert.match(partialFull,/Note whether HALT signals cluster in a single domain type or span diverse domains/);
assert.match(partialFull,/Do not infer or project signals for absent Directors/);
console.log("E02 pinned instructions, selected structures, and challenge focus verified.");
assert.equal(
  buildCoverageNote("FULL",DIRECTORS,DIRECTORS),
  "Full coverage: all 13 directors invoked."
);
assert.match(
  buildCoverageNote("CORE",active,DIRECTORS),
  /^Partial coverage \(CORE mode\): 5 of 13 directors invoked\. Omitted:/
);
assert.equal(RUNTIME_CONTRACT,"2.0-recovery");
assert.equal(LEDGER_SCHEMA,"3.0.0-alpha.2");

const app=fs.readFileSync("App_FINAL.jsx","utf8");
const moved=[
  "buildCoverageNote",
  "buildEmbeddedDocs",
  "buildSessionEvidence",
  "buildWebNote",
  "ctxBlocks",
  "buildCoveragePreamble",
  "OUTPUT_CALIBRATION_RULE",
  "directorSystem",
  "metaSystem",
  "surfaceMapperSystem",
  "realityAnchorSystem",
  "stressSystem",
  "chairSystem",
  "chairDialogueSystem",
  "epistemicAuditorSystem",
  "adversarialProbeSystem",
  "directorBriefSystem",
  "lensComparatorSystem",
  "comparatorJsonSystem",
];
for(const name of moved){
  if(new RegExp("(?:function|var|const)\\s+"+name+"\\b").test(app)){
    throw new Error(name+" remains locally defined in App_FINAL.jsx");
  }
}
assert.ok(app.includes("./src/prompt-builders.js"));
assert.ok(app.includes("./src/coverage.js"));
assert.ok(app.includes("./src/pipeline.js"));
assert.ok(!/async function\s+enforceSynthesisAuthority\s*\(/.test(app));
assert.ok(!/async function\s+callGovernedSynthesis\s*\(/.test(app));
assert.ok(!/function\s+commitToLedger\s*\(/.test(app));
assert.ok(/async function\s+runBoard\s*\(/.test(app));
assert.ok(/function\s+parseDashboard\s*\(/.test(app));

console.log("PHDSS prompt-builder equivalence verification passed.");
console.log("Pre-extraction prompt fingerprints: "+actual.length+" PASS");
console.log("Shared coverage helper: PASS");
console.log("Runtime/ledger constants: PASS");
console.log("Prompt-builder scope guards: PASS");
