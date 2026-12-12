import assert from "node:assert/strict";
import fs from "node:fs";

import {
  compressionSystem,
  assessProvenanceMonotonicity,
  executiveDiscovery,
  stripJsonFenceText,
  deterministicDirectorBrief,
  compressDirectorOutput,
  synthesisLayerForModule,
  synthesisBriefSystem,
  deterministicSynthesisBrief,
  compressSynthesisOutput,
  formatBriefForSynthesis,
  directorSynthesisInputKind,
} from "../src/runtime/governance-compression.js";
import {
  validDirectorBrief,
  validSurfaceBrief,
} from "./fixtures/governance-record-contracts.js";

const provenanceFixture=JSON.parse(
  fs.readFileSync("tests/fixtures/synthetic/provenance-monotonicity.json","utf8")
);

const failures=[];
async function check(label,fn){
  try { await fn(); }
  catch(error){ failures.push(label+": "+error.message); }
}

await check("Director compression prompt contract",async function(){
  const prompt=compressionSystem();
  assert.match(prompt,/Governance Brief Extractor/);
  assert.match(prompt,/governance_record/);
  assert.match(prompt,/Return ONLY valid JSON/);
});

await check("Compression prompts preserve epistemic provenance",async function(){
  const directorPrompt=compressionSystem();
  const synthesisPrompt=synthesisBriefSystem("Reality Anchor");
  assert.match(directorPrompt,/EPISTEMIC PROVENANCE IS MONOTONIC/);
  assert.match(directorPrompt,/Convergence is not corroboration/);
  assert.match(synthesisPrompt,/EPISTEMIC PROVENANCE IS MONOTONIC/);
  assert.match(synthesisPrompt,/multi-Director convergence/);
});

await check("Synthetic provenance monotonicity fixture",async function(){
  assert.equal(provenanceFixture.fixture_class,"synthetic_provenance_monotonicity");
  for(const testCase of provenanceFixture.cases){
    const result=assessProvenanceMonotonicity(testCase.source,testCase.compressed);
    assert.equal(
      !result.violates,
      testCase.expected_permitted,
      testCase.id+": permitted mismatch"
    );
    assert.equal(
      result.reason,
      testCase.expected_reason,
      testCase.id+": reason mismatch"
    );
  }
  const ids=new Set(provenanceFixture.cases.map(x=>x.id));
  assert.ok(ids.has("invalid-unverified-to-confirmed"));
  assert.ok(ids.has("invalid-unconfirmed-to-absent"));
  assert.ok(ids.has("invalid-not-demonstrated-to-does-not-exist"));
  assert.ok(ids.has("invalid-inferred-to-established"));
  assert.ok(ids.has("invalid-convergence-to-confirmation"));
  assert.ok(ids.has("permitted-confidence-downshift"));
});

await check("R02: qualified evidence language and independent mixed-claim controls",async function(){
  const weak="The modelled saving remains unverified. Resident consultation has not been documented.";
  for(const statement of [
    "The saving is not established.",
    "The saving must be established.",
    "The committee should not treat the saving as established.",
    "The saving should not be treated as established.",
    "The saving is not yet independently verified.",
    "If the saving is confirmed, uncertainty can be reconsidered.",
    "Resident consultation remains undocumented.",
    "Resident consultation is absent from the supplied record.",
    "The supplied record does not establish that resident consultation did not occur."
  ])assert.equal(assessProvenanceMonotonicity(weak,statement).violates,false,statement);
  for(const statement of [
    "The saving is established.",
    "The saving is not established, but the consultation is confirmed.",
    "The saving is not established and consultation is confirmed.",
    "The saving must be established. The consultation is verified.",
    "Resident consultation has not occurred.",
    "Resident consultation did not occur.",
    "Consultation remains undocumented, but consultation did not occur."
  ])assert.equal(assessProvenanceMonotonicity(weak,statement).violates,true,statement);
  assert.equal(assessProvenanceMonotonicity(weak,JSON.stringify({a:"The saving is not established",b:"Consultation is verified"})).violates,true);
  assert.equal(assessProvenanceMonotonicity(weak,JSON.stringify({a:"The saving must be established",b:"Consultation remains undocumented"})).violates,false);
  assert.equal(assessProvenanceMonotonicity("Consultation did not occur. Its consequences are unknown.","Consultation did not occur.").violates,false);
  assert.equal(assessProvenanceMonotonicity("Consultation is undocumented; the record does not establish that consultation did not occur.","Consultation did not occur.").violates,true);
});

await check("R02 round 2: article-bearing qualification and mixed claims",async function(){
  // Invented examples only; actual rehearsal responses are checked offline.
  const weak="The estimated efficiency gain is unverified. Participation is undocumented.";
  for(const statement of [
    "The committee should not treat the projected efficiency gain as an established operational finding.",
    "The committee should not treat the projected $125,000 efficiency gain as an established operational finding.",
    "The estimated efficiency gain should not be treated as an established finding.",
    "The committee must not regard the estimate as a verified finding.",
    "The committee should not describe the estimate as the independently verified result.",
    "An estimate of the service benefit must be established before drawing conclusions."
  ])assert.equal(assessProvenanceMonotonicity(weak,statement).violates,false,statement);
  for(const statement of [
    "The committee treats the projected efficiency gain as an established finding.",
    "The efficiency gain is an established finding.",
    "The projected $125,000 efficiency gain is an established operational finding.",
    "The committee should not treat the projected $125,000 efficiency gain as an established operational finding, but participation is confirmed.",
    "The committee should not treat the gain as an established finding, but participation is confirmed.",
    "The committee should not treat the gain as an established finding and regards participation as verified.",
    "The gain should not be treated as an established finding. Participation is verified."
  ])assert.equal(assessProvenanceMonotonicity(weak,statement).violates,true,statement);
  assert.equal(assessProvenanceMonotonicity(weak,JSON.stringify({a:"The gain should not be treated as an established finding",b:"Participation is a verified fact"})).violates,true);
  assert.equal(assessProvenanceMonotonicity(weak,JSON.stringify({a:"The gain should not be treated as an established finding",b:"An estimate of service benefit must be established"})).violates,false);
});

await check("Executive discovery behavior",async function(){
  assert.equal(
    executiveDiscovery("**Key Discovery** Synthetic finding\n\n**Next**\nOther"),
    "Synthetic finding"
  );
  assert.equal(
    executiveDiscovery("## EXECUTIVE LAYER\nSynthetic executive finding.\n\nMore detail.\n---\n## DIRECTOR ANALYSIS"),
    "Synthetic executive finding."
  );
});

await check("JSON fence stripping behavior",async function(){
  assert.equal(stripJsonFenceText("~~~"),"~~~");
  assert.equal(stripJsonFenceText("```json\n{\"a\":1}\n```"),"{\"a\":1}");
});

await check("Deterministic Director fallback preserves extraction",async function(){
  const source=[
    "**Key Discovery** Synthetic discovery",
    "",
    "**Primary Tension**",
    "speed versus assurance",
    "",
    "**Recommendation Signal**: CAUTION — unresolved evidence remains.",
    "",
    "Confidence: MEDIUM",
    "",
    "**Non-Negotiable Conditions**",
    "- Validate locally",
    "",
    "**Credible Harm Scenarios**",
    "- Delayed care",
    "",
    "**Key Assumptions**",
    "- Data are complete",
    "",
    "**View Change Triggers**",
    "- New evidence emerges",
    "",
    "**Regulatory Blockers**",
    "- Synthetic blocker",
    "",
    "**Governance Implication**",
    "Keep the unresolved tension visible."
  ].join("\n");
  const brief=JSON.parse(deterministicDirectorBrief("Safety",source,"synthetic failure"));
  assert.equal(brief.director,"Safety");
  assert.equal(brief.signal,"CAUTION");
  assert.equal(brief.confidence,"MEDIUM");
  assert.equal(brief.governance_record.key_discovery,"Synthetic discovery");
  assert.deepStrictEqual(brief.prerequisites,["Validate locally"]);
  assert.match(brief.overflow_flags[0],/^DETERMINISTIC_FALLBACK: synthetic failure$/);
});

await check("Failed Director bypasses model compression",async function(){
  let calls=0;
  const text=await compressDirectorOutput("Safety","[Director failed: timeout]",{
    apiCallImpl:async function(){calls++; throw new Error("must not call");}
  });
  const brief=JSON.parse(text);
  assert.equal(calls,0);
  assert.equal(brief.signal,"FAILED");
  assert.deepStrictEqual(brief.overflow_flags,["DIRECTOR_FAILED"]);
});

await check("Director compression accepts valid first attempt",async function(){
  let calls=0;
  const text=await compressDirectorOutput("Safety","Synthetic completed Director output.\n**Recommendation Signal**: HALT — synthetic rationale.",{
    apiCallImpl:async function(){calls++; return {text:"```json\n"+JSON.stringify(validDirectorBrief)+"\n```"};}
  });
  assert.equal(calls,1);
  assert.deepStrictEqual(JSON.parse(text),validDirectorBrief);
});

await check("Director compression retries epistemic promotion",async function(){
  const source="The capability remains unverified in the supplied record.\n**Recommendation Signal**: HALT — synthetic rationale.";
  const promoted=structuredClone(validDirectorBrief);
  promoted.governance_record.key_discovery="The capability is confirmed.";
  const preserved=structuredClone(validDirectorBrief);
  preserved.governance_record.key_discovery="The capability remains unverified.";
  let calls=0;
  const text=await compressDirectorOutput("Safety",source,{
    apiCallImpl:async function(){
      calls++;
      return {text:JSON.stringify(calls===1?promoted:preserved)};
    }
  });
  assert.equal(calls,2);
  assert.equal(JSON.parse(text).governance_record.key_discovery,"The capability remains unverified.");
});

await check("Director compression retries malformed extraction",async function(){
  const userMessages=[];
  let calls=0;
  const text=await compressDirectorOutput("Safety","Synthetic completed Director output.\n**Recommendation Signal**: HALT — synthetic rationale.",{
    apiCallImpl:async function(system,user){
      userMessages.push(user);
      calls++;
      return {text:calls===1?"{}":JSON.stringify(validDirectorBrief)};
    }
  });
  assert.equal(calls,2);
  assert.deepStrictEqual(JSON.parse(text),validDirectorBrief);
  assert.match(userMessages[1],/previous extraction attempt was unusable/);
});

await check("Director compression falls back after two invalid attempts",async function(){
  let calls=0;
  const text=await compressDirectorOutput("Safety","**Recommendation Signal**: CAUTION — synthetic rationale.",{
    apiCallImpl:async function(){calls++; return {text:"{}"};}
  });
  const brief=JSON.parse(text);
  assert.equal(calls,2);
  assert.equal(brief.signal,"CAUTION");
  assert.match(brief.overflow_flags[0],/^DETERMINISTIC_FALLBACK: invalid Director Governance Brief schema$/);
});

await check("E03 rejects invented model signals and preserves useful source analysis",async function(){
  const cases=[
    ["**Recommendation Signal**: PROCEED — synthetic rationale.","PROCEED"],
    ["**Recommendation Signal**: CAUTION — synthetic rationale.","CAUTION"],
    ["**Recommendation Signal**: HALT — synthetic rationale.","HALT"],
    ["NOT APPLICABLE — outside mandate.","NOT APPLICABLE"],
    ["**Key Discovery** Synthetic useful analysis without a signal.","UNDEFINED"],
    ["[Director failed: timeout]","FAILED"],
    ["**Recommendation Signal**: halt — unsupported casing.","UNDEFINED"],
    ["**Recommendation Signal**: NOT HALT","UNDEFINED"],
    ["**Recommendation Signal**: HALT\n**Recommendation Signal**: PROCEED","UNDEFINED"]
  ];
  for(const [source,expected] of cases){
    const fallback=JSON.parse(deterministicDirectorBrief("Safety",source,"synthetic"));
    assert.equal(fallback.signal,expected);
    let calls=0;
    const events=[];
    const wrong=expected==="CAUTION"?"HALT":"CAUTION";
    const result=JSON.parse(await compressDirectorOutput("Safety",source,{
      apiCallImpl:async()=>{calls++;return {text:JSON.stringify({...validDirectorBrief,signal:wrong})};},
      onCompressionProvenance:async event=>events.push(event)
    }));
    assert.equal(result.signal,expected);
    assert.equal(calls,expected==="FAILED"?0:2);
    if(expected!=="FAILED"){
      assert.equal(events.filter(e=>e.status==="rejected").length,2);
      assert.ok(events.filter(e=>e.status==="rejected").every(e=>/signal attribution mismatch/.test(e.error)));
    }
    if(expected==="UNDEFINED"&&source.includes("Synthetic useful"))assert.match(result.core_judgment,/Synthetic useful analysis/);
    assert.match(formatBriefForSynthesis(JSON.stringify(result),source),new RegExp("Signal: "+expected+" \\|"));
    if(expected!=="FAILED"){
      let accepted=0;
      const correct=JSON.parse(await compressDirectorOutput("Safety",source,{
        apiCallImpl:async()=>{accepted++;return {text:JSON.stringify({...validDirectorBrief,signal:expected})};}
      }));
      assert.equal(correct.signal,expected);
      assert.equal(accepted,1);
    }
  }
});

await check("Synthesis layer mapping remains exact",async function(){
  assert.equal(synthesisLayerForModule("Decision Surface Map"),"surface_map");
  assert.equal(synthesisLayerForModule("Epistemic Confidence Audit"),"epistemic_audit");
  assert.equal(synthesisLayerForModule("Cross-Domain Tension Analysis"),"cross_domain_tension_analysis");
  assert.equal(synthesisLayerForModule("Reality Anchor"),"reality_anchor");
  assert.equal(synthesisLayerForModule("Adversarial Probe"),"adversarial_probe");
  assert.equal(synthesisLayerForModule("Decision Stress Test"),"stress_test");
  assert.equal(synthesisLayerForModule("Chair Decision"),"chair");
  assert.equal(synthesisLayerForModule("Governance Comparator"),"comparator");
  assert.equal(synthesisLayerForModule("Unknown"),"chair");
});

await check("Synthesis compression prompt retains authority contract",async function(){
  const prompt=synthesisBriefSystem("Decision Surface Map");
  assert.match(prompt,/verdict_label must be exactly 'Dominant Signal'/);
  assert.match(prompt,/PHDSS AUTHORITY CONTRACT/);
  assert.match(prompt,/landscape legibility/);
});

await check("Synthesis compression accepts valid safe first attempt",async function(){
  let calls=0;
  const text=await compressSynthesisOutput("Decision Surface Map","Synthetic completed synthesis output",{
    apiCallImpl:async function(){calls++; return {text:JSON.stringify(validSurfaceBrief)};}
  });
  assert.equal(calls,1);
  assert.deepStrictEqual(JSON.parse(text),validSurfaceBrief);
});

await check("Synthesis compression retries provenance promotion",async function(){
  const source="Regional capability is not demonstrated in the supplied record.";
  const promoted={
    ...validSurfaceBrief,
    key_discovery:"Regional capability does not exist."
  };
  const preserved={
    ...validSurfaceBrief,
    key_discovery:"Regional capability is not demonstrated in the supplied record."
  };
  let calls=0;
  const text=await compressSynthesisOutput("Decision Surface Map",source,{
    apiCallImpl:async function(){
      calls++;
      return {text:JSON.stringify(calls===1?promoted:preserved)};
    }
  });
  assert.equal(calls,2);
  assert.equal(JSON.parse(text).key_discovery,"Regional capability is not demonstrated in the supplied record.");
});

await check("Authority violation consumes synthesis retry",async function(){
  let calls=0;
  const violating={
    ...validSurfaceBrief,
    governance_implication:"The Board should approve the proposal."
  };
  const text=await compressSynthesisOutput("Decision Surface Map","Synthetic completed synthesis output",{
    apiCallImpl:async function(){
      calls++;
      return {text:JSON.stringify(calls===1?violating:validSurfaceBrief)};
    }
  });
  assert.equal(calls,2);
  assert.deepStrictEqual(JSON.parse(text),validSurfaceBrief);
});

await check("Repeated authority violation reaches deterministic fallback",async function(){
  let calls=0;
  const violating={
    ...validSurfaceBrief,
    governance_implication:"The Board should approve the proposal."
  };
  const source=[
    "**Key Discovery** Synthetic synthesis discovery",
    "",
    "**Dominant Signal**",
    "CAUTION",
    "",
    "**Governance Implication**",
    "Keep the decision space open."
  ].join("\n");
  const text=await compressSynthesisOutput("Decision Surface Map",source,{
    apiCallImpl:async function(){calls++; return {text:JSON.stringify(violating)};}
  });
  const brief=JSON.parse(text);
  assert.equal(calls,2);
  assert.equal(brief.verdict_label,"Dominant Signal");
  assert.equal(brief.verdict,"CAUTION");
  assert.match(brief._fallback_reason,/synthesis Governance Brief authority violation/);
});

await check("Empty synthesis source uses deterministic fallback without API",async function(){
  let calls=0;
  const text=await compressSynthesisOutput("Decision Surface Map","",{
    apiCallImpl:async function(){calls++; throw new Error("must not call");}
  });
  const brief=JSON.parse(text);
  assert.equal(calls,0);
  assert.equal(brief.module,"Decision Surface Map");
  assert.equal(brief._fallback_reason,"module did not produce output");
});

await check("Deterministic synthesis verdict extraction",async function(){
  const text=deterministicSynthesisBrief(
    "Epistemic Confidence Audit",
    "**Key Discovery** Synthetic epistemic finding\n\n**Epistemic Health Score**: WEAK",
    "synthetic reason"
  );
  const brief=JSON.parse(text);
  assert.equal(brief.verdict_label,"Epistemic Health Score");
  assert.equal(brief.verdict,"WEAK");
  assert.equal(brief.key_discovery,"Synthetic epistemic finding");
  assert.equal(brief._fallback_reason,"synthetic reason");
});

await check("D3 dominant signal survives deterministic compression and UI badge parsing",async function(){
  const ui=fs.readFileSync("App_FINAL.jsx","utf8");
  const sourceRegex=ui.match(/var domM = text\.match\(\/([^\n]+)\/i\);/);
  assert.ok(sourceRegex,"actual UI Dominant Signal parser must exist");
  const badgeRegex=new RegExp(sourceRegex[1],"i");
  for (const signal of ["PROCEED","CAUTION","HALT","MIXED","UNKNOWN"]){
    for (const format of ["**Dominant Signal**\n"+signal,"**Dominant Signal**: PRELIMINARY — "+signal,"**Dominant Signal**: PRELIMINARY "+signal+" (5/14 directors) — synthetic","**Dominant Signal**: PRELIMINARY ["+signal+"]\n(5/14 directors) — synthetic"]){
      const brief=JSON.parse(deterministicSynthesisBrief("Decision Surface Map",format,"synthetic D3 fallback"));
      assert.equal(brief.verdict_label,"Dominant Signal");
      assert.equal(brief.verdict,signal);
      assert.equal((format.match(badgeRegex)||[])[2],signal);
    }
  }
});

await check("D3 neutral colour follows leading signal, not explanatory words",async function(){
  const ui=fs.readFileSync("App_FINAL.jsx","utf8");
  const start=ui.indexOf("function governanceVerdictColor(");
  const end=ui.indexOf("\nfunction directorBriefToGovernanceRecord",start);
  assert.ok(start>=0&&end>start);
  const palette={PROCEED:"P",CAUTION:"C",HALT:"H"};
  const colour=Function("GOVERNANCE_SIGNAL_COLORS","GOVERNANCE_NEUTRAL_COLOR",ui.slice(start,end)+"\nreturn governanceVerdictColor;")(palette,"N");
  for(const signal of ["PROCEED","CAUTION","HALT","MIXED","UNKNOWN"]){
    const expected=palette[signal]||"N";
    assert.equal(colour("Dominant Signal",signal+" — 0 PROCEED / 0 CAUTION / 0 HALT"),expected);
    assert.equal(colour("Dominant Signal","PRELIMINARY "+signal+" (5/14 directors) — HALT"),expected);
  }
  assert.equal(colour("Dominant Signal","No valid signal; HALT was mentioned"),"N");
  const bs=ui.indexOf("function extractStatusBadge(");
  const be=ui.indexOf("  return <span",bs);
  assert.ok(bs>=0&&be>bs);
  const badge=Function(ui.slice(bs,be)+"return {label,col,bg};\n}\nreturn extractStatusBadge;")();
  for(const signal of ["MIXED","UNKNOWN"]){
    const result=badge("**Dominant Signal**: PRELIMINARY "+signal+" (5/14 directors) — HALT","surfacemap");
    assert.deepStrictEqual(result,{label:signal,col:"#64748B",bg:"#F1F5F9"});
  }
});

await check("Synthesis formatting preserves technical brief shape",async function(){
  const text=formatBriefForSynthesis(JSON.stringify(validDirectorBrief),"**Recommendation Signal**: HALT — synthetic source.");
  assert.match(text,/DIRECTOR: Safety, Quality & Harm/);
  assert.match(text,/Signal: HALT \| Confidence: HIGH/);
  assert.match(text,/Critical Risks:/);
  assert.match(text,/Coverage Limit:/);
  assert.match(formatBriefForSynthesis("{bad json","fallback"),/FULL PROCESSED DIRECTOR SOURCE FOLLOWS[\s\S]*fallback$/);
});

await check("R03 full-source routing preserves exact source and signal",async function(){
  const source="**Recommendation Signal**: HALT\n"+("Invented sensitivity detail. ".repeat(100))+"\nFINAL DISTINCTIVE INCENTIVE DETAIL";
  const brief=JSON.stringify(validDirectorBrief);
  const fallback=deterministicDirectorBrief("Safety",source,"invented rejection");
  assert.equal(directorSynthesisInputKind(brief,source),"BRIEF");
  assert.equal(formatBriefForSynthesis(brief,source).includes("FINAL DISTINCTIVE"),false);
  for(const value of [fallback,null,"{}",JSON.stringify({...validDirectorBrief,signal:"CAUTION"})]){
    assert.equal(directorSynthesisInputKind(value,source),"FULL_SOURCE");
    const input=formatBriefForSynthesis(value,source);
    assert.ok(input.endsWith(source));
    assert.match(input,/Signal: HALT \|/);
  }
  assert.equal(directorSynthesisInputKind(null,"[Director failed: invented timeout]"),"FAILED_DIRECTOR");
  assert.match(formatBriefForSynthesis(null,"[Director failed: invented timeout]"),/DIRECTOR EXECUTION FAILED/);
  assert.equal(directorSynthesisInputKind(brief,""),"SOURCE_UNAVAILABLE");
  assert.doesNotMatch(formatBriefForSynthesis(brief,""),/Synthetic harm pathway/);
});

const app=fs.readFileSync("App_FINAL.jsx","utf8");
const removedDefinitions=[
  "compressionSystem",
  "executiveDiscovery",
  "stripJsonFenceText",
  "deterministicDirectorBrief",
  "compressDirectorOutput",
  "synthesisBriefSystem",
  "deterministicSynthesisBrief",
  "compressSynthesisOutput",
  "formatBriefForSynthesis",
  "synthesisLayerForModule",
];
for(const name of removedDefinitions){
  if(new RegExp("(?:async\\s+)?function\\s+"+name+"\\s*\\(").test(app)){
    failures.push(name+" remains locally defined");
  }
}

if(!app.includes("./src/pipeline.js")) failures.push("governance pipeline runtime is not wired");
if(/async function\s+enforceSynthesisAuthority\s*\(/.test(app)) failures.push("authority enforcement remains duplicated in App_FINAL.jsx");
if(/async function\s+callGovernedSynthesis\s*\(/.test(app)) failures.push("governed synthesis remains duplicated in App_FINAL.jsx");
if(/async function\s+storeSynthesisBrief\s*\(/.test(app)) failures.push("synthesis brief storage remains duplicated in App_FINAL.jsx");
if(/function\s+commitToLedger\s*\(/.test(app)) failures.push("ledger assembly remains duplicated in App_FINAL.jsx");
if(!/function\s+parseDashboard\s*\(/.test(app)) failures.push("parseDashboard moved");
if(!/async function\s+runBoard\s*\(/.test(app)) failures.push("React pipeline adapter moved");

if(failures.length){
  console.error("PHDSS Governance Brief compression verification failed:");
  failures.forEach(function(failure){console.error("- "+failure);});
  process.exit(1);
}

console.log("PHDSS Governance Brief compression verification passed.");
console.log("Director compression retry/fallback: PASS");
console.log("Synthesis compression retry/fallback: PASS");
console.log("Authority-violation retry behavior: PASS");
console.log("Provenance monotonicity retry behavior: PASS");
console.log("Deterministic fallback extraction: PASS");
console.log("Compression scope guards: PASS");
