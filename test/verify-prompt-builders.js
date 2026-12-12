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
// Preserve equivalence fingerprints; separately exercise D3 runtime compatibility.
for (const mode of ["CORE","FULL","CHAIR_SPECIFIED"]) {
  const mixedSurface=surfaceMapperSystem(mode,active,instructions,"MIXED");
  const unknownSurface=surfaceMapperSystem(mode,active,instructions,"UNKNOWN");
  assert.match(mixedSurface,/positive tie for the highest valid signal count/);
  assert.match(unknownSurface,/PROCEED \/ CAUTION \/ HALT \/ MIXED \/ UNKNOWN/);
  assert.match(unknownSurface,/zero valid parsed Director signals/);
  assert.match(unknownSurface,/do not infer missing signals/);
  const tally=(proceed,caution,halt)=>({proceed,caution,halt,notApplicable:0,undefinedCount:0,total:proceed+caution+halt});
  const mixedProbe=adversarialProbeSystem("MIXED",mode,active,instructions,tally(4,1,4));
  const cautionHalt=adversarialProbeSystem("MIXED",mode,active,instructions,tally(0,2,2));
  const proceedCaution=adversarialProbeSystem("MIXED",mode,active,instructions,tally(2,2,0));
  const threeWay=adversarialProbeSystem("MIXED",mode,active,instructions,tally(2,2,2));
  assert.match(cautionHalt,/HIGHEST VALID SIGNAL SET: CAUTION, HALT/);
  assert.match(cautionHalt,/Examine harms of inaction and distinguish conditional action from rejection/);
  assert.match(proceedCaution,/HIGHEST VALID SIGNAL SET: PROCEED, CAUTION/);
  assert.match(proceedCaution,/each tied pathway/);
  assert.match(threeWay,/Examine all competing pathways/);
  assert.match(threeWay,/HIGHEST VALID SIGNAL SET: PROCEED, CAUTION, HALT/);
  assert.match(adversarialProbeSystem("PROCEED",mode,active,instructions,tally(3,1,0)),/Examine risks of proceeding/);
  for (const [signal,counts] of [["CAUTION",[0,3,1]],["HALT",[0,1,3]]]){
    assert.match(adversarialProbeSystem(signal,mode,active,instructions,tally(...counts)),/Examine harms of inaction/);
  }
  const unknownProbe=adversarialProbeSystem("UNKNOWN",mode,active,instructions);
  assert.match(mixedProbe,/HIGHEST VALID SIGNAL SET: PROCEED, HALT/);
  assert.match(mixedProbe,/each tied pathway/);
  assert.match(unknownProbe,/Do not infer a direction/);
  assert.match(unknownProbe,/preserve the human decision boundary/);
}
// E01-5: real pinned byte identities (Git blob hashes), not placeholder fixtures.
// This is a known-conflict characterisation, not a claim of instruction alignment.
// E02 must replace it with positive conflict-free pinned-byte checks.
const {createHash}=await import("node:crypto");
const pinnedFiles={surfacemap:"021502e300c2e8ac1b6914e31f16a627a038d682",probe:"a4224a3d145324c05b24f61fc7dcc19355b2295d"};
const pinned={};
for(const [key,expected] of Object.entries(pinnedFiles)){
  const bytes=fs.readFileSync(key+".md");
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  assert.equal(blob,expected,"baseline pinned bytes for "+key);
  pinned[key]=bytes.toString("utf8").trim();
}
const knownUnknown=surfaceMapperSystem("FULL",active,pinned,"UNKNOWN");
assert.ok(knownUnknown.includes("{ACTIVE_STRUCTURE}"));
assert.match(knownUnknown,/PROCEED \/ CAUTION \/ HALT \/ MIXED\]/);
assert.match(knownUnknown,/PROCEED \/ CAUTION \/ HALT \/ MIXED \/ UNKNOWN/);
const knownProbe=adversarialProbeSystem("MIXED","FULL",active,pinned,{proceed:0,caution:2,halt:2,notApplicable:0,undefinedCount:0,total:4});
assert.ok(knownProbe.includes("{DOMINANT_SIGNAL}"));
assert.match(knownProbe,/HIGHEST VALID SIGNAL SET: CAUTION, HALT/);
assert.match(knownProbe,/Examine harms of inaction and distinguish conditional action from rejection/);
console.log("E01 pinned instruction conflicts characterised; E02 alignment still required.");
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
