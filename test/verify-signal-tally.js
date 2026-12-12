import assert from "node:assert/strict";
import fs from "node:fs";

import {
  extractDirectorSignal,
  classifyDirectorSignal,
  dominantSignalFromCounts,
  tallyDirectorSignals,
} from "../src/signal-tally.js";
import { runGovernancePipeline } from "../src/pipeline.js";

// L-18 regression: every stage told the dominant signal or the signal counts
// must receive the same values from one shared tally.

const failures=[];
async function check(label,fn){
  try { await fn(); }
  catch(error){ failures.push(label+": "+error.message); }
}

function directorOutput(signal){
  return [
    "**Key Finding**",
    "Synthetic finding.",
    "**Recommendation Signal**: "+signal+" — synthetic rationale.",
  ].join("\n");
}

const NOT_APPLICABLE_OUTPUT="NOT APPLICABLE — synthetic proposal is outside this Director's mandate.";

await check("signal extraction",async function(){
  assert.equal(extractDirectorSignal(directorOutput("PROCEED")),"PROCEED");
  assert.equal(extractDirectorSignal("**Recommendation Signal**: [CAUTION] - x"),"CAUTION");
  assert.equal(extractDirectorSignal("**Recommendation Signal** HALT"),"HALT");
  assert.equal(extractDirectorSignal("**Recommendation Signal**: proceed"),null);
  assert.equal(extractDirectorSignal("no signal here"),null);
  assert.equal(extractDirectorSignal(undefined),null);
});

await check("E03 preserves distinct source signal states",async function(){
  for(const signal of ["PROCEED","CAUTION","HALT"])assert.equal(classifyDirectorSignal(directorOutput(signal)),signal);
  assert.equal(classifyDirectorSignal(NOT_APPLICABLE_OUTPUT),"NOT APPLICABLE");
  assert.equal(classifyDirectorSignal("**Recommendation Signal**: NOT APPLICABLE"),"NOT APPLICABLE");
  assert.equal(classifyDirectorSignal("Useful analysis without a signal."),"UNDEFINED");
  assert.equal(classifyDirectorSignal("[Director failed: timeout]"),"FAILED");
  assert.equal(classifyDirectorSignal("[Director failed: NOT APPLICABLE]"),"FAILED");
  assert.equal(classifyDirectorSignal("An unrelated NOT APPLICABLE example"),"UNDEFINED");
  assert.equal(classifyDirectorSignal("**Recommendation Signal**: NOT HALT"),"UNDEFINED");
  assert.equal(classifyDirectorSignal(directorOutput("HALT")+"\n"+directorOutput("PROCEED")),"UNDEFINED");
  assert.equal(classifyDirectorSignal(directorOutput("HALT")+"\n"+directorOutput("HALT")),"HALT");
  const t=tallyDirectorSignals([{output:"[Director failed: timeout]"},{output:NOT_APPLICABLE_OUTPUT},{output:"Useful analysis."}]);
  assert.deepStrictEqual({...t},{proceed:0,caution:0,halt:0,notApplicable:1,undefinedCount:2,total:3,dominant:"UNKNOWN"});
});

await check("E05 dashboard and Director card use authoritative source classification",async function(){
  const app=fs.readFileSync("App_FINAL.jsx","utf8");
  assert.match(app,/import \{ classifyDirectorSignal \} from "\.\/src\/signal-tally\.js"/);
  // Exercise the actual signal extraction portions of the UI without JSX.
  const dashboardStart=app.indexOf("  var signals = active.map(function(d){",app.indexOf("function parseDashboard("));
  const dashboardEnd=app.indexOf("\n  });",dashboardStart)+6;
  const cardStart=app.indexOf("  var signal = ",app.indexOf("function DirectorCard("));
  const cardEnd=app.indexOf("  var isFailed",cardStart);
  assert.ok(dashboardStart>=0&&dashboardEnd>dashboardStart&&cardStart>=0&&cardEnd>cardStart);
  const dashboard=Function("active","dirOutputs","classifyDirectorSignal","extractBulletLines",app.slice(dashboardStart,dashboardEnd)+"\nreturn signals;"); 
  const card=Function("output","classifyDirectorSignal",app.slice(cardStart,cardEnd)+"\nreturn signal;");
  const cases=[
    [directorOutput("PROCEED"),"PROCEED"],[directorOutput("CAUTION"),"CAUTION"],[directorOutput("HALT"),"HALT"],
    [NOT_APPLICABLE_OUTPUT,"NOT APPLICABLE"],["[Director failed: timeout]","FAILED"],
    ["Useful analysis","UNDEFINED"],["**Recommendation Signal**: PROCEED with conditions","UNDEFINED"],
    ["**Recommendation Signal**: CAUTION (conditional…)","UNDEFINED"],["**Recommendation Signal**: CAUTION/HALT","UNDEFINED"],
    ["An unrelated NOT APPLICABLE example","UNDEFINED"],["**Recommendation Signal**: NOT HALT","UNDEFINED"]
  ];
  for(const [output,expected] of cases){
    assert.equal(classifyDirectorSignal(output),expected);
    assert.equal(dashboard([{id:"x"}],{x:output},classifyDirectorSignal,()=>[])[0].signal,expected);
    assert.equal(card(output,classifyDirectorSignal),expected);
  }
  assert.equal(dashboard([{id:"x"}],{},classifyDirectorSignal,()=>[])[0].signal,"PENDING");
  assert.equal(card("",classifyDirectorSignal),null);
});

await check("D3 aggregate semantics (unique leader, all ties, zero)",async function(){
  assert.equal(dominantSignalFromCounts(0,0,0),"UNKNOWN");
  for (const counts of [[NaN,2,1],[-1,0,0],[Infinity,0,0],[0.5,0,0],["2",0,0]]){
    assert.throws(()=>dominantSignalFromCounts(...counts),RangeError);
  }
  assert.equal(dominantSignalFromCounts(3,1,1),"PROCEED");
  assert.equal(dominantSignalFromCounts(1,3,1),"CAUTION");
  assert.equal(dominantSignalFromCounts(1,1,3),"HALT");
  assert.equal(dominantSignalFromCounts(2,2,0),"MIXED");
  assert.equal(dominantSignalFromCounts(0,2,2),"MIXED");
  assert.equal(dominantSignalFromCounts(2,2,2),"MIXED");
  assert.equal(dominantSignalFromCounts(4,1,4),"MIXED");
  assert.equal(dominantSignalFromCounts(12,0,1),"PROCEED");
  assert.equal(dominantSignalFromCounts(5,2,2),"PROCEED");
  assert.equal(dominantSignalFromCounts(2,5,2),"CAUTION");
  assert.equal(dominantSignalFromCounts(2,2,5),"HALT");
});

await check("tally counts, NOT APPLICABLE and undefined",async function(){
  const t=tallyDirectorSignals([
    {output:directorOutput("PROCEED")},
    {output:directorOutput("CAUTION")},
    {output:directorOutput("HALT")},
    {output:NOT_APPLICABLE_OUTPUT},
    {output:"NOT APPLICABLE but **Recommendation Signal**: proceed"},
    {output:"[Director failed: synthetic]"},
  ]);
  assert.deepStrictEqual({...t},{proceed:1,caution:1,halt:1,notApplicable:1,undefinedCount:2,total:6,dominant:"MIXED"});
  assert.equal(Object.isFrozen(t),true);
  assert.equal(tallyDirectorSignals([]).dominant,"UNKNOWN");
  const absent=tallyDirectorSignals([{output:NOT_APPLICABLE_OUTPUT},{output:"[Director failed: synthetic]"},{output:"no parsed signal"}]);
  assert.deepStrictEqual({...absent},{proceed:0,caution:0,halt:0,notApplicable:1,undefinedCount:2,total:3,dominant:"UNKNOWN"});
  for(const signals of [["PROCEED","HALT","PROCEED","HALT"],["HALT","PROCEED","HALT","PROCEED"]]){
    assert.equal(tallyDirectorSignals(signals.map(s=>({output:directorOutput(s)}))).dominant,"MIXED");
  }
  assert.equal(tallyDirectorSignals(null).total,0);
});

function baseConfig(){
  return {
    decision:"Synthetic governance decision",
    decisionId:"DR-TEST-L18",
    decisionSignal:"Synthetic decision signal",
    orgContext:"Synthetic organisation",
    analysisMode:"CHAIR_SPECIFIED",
    chairSelectedIds:["equity"],
    docs:{},
    instructions:{},
    webSearch:false,
    publicWebSearch:false,
    sessionEvidence:[],
    autoContinue:true,
    totalLoadedDocs:0,
    instrLoadState:"ready",
    ctx:{decisionSignal:"Synthetic decision signal",orgContext:"Synthetic organisation",constraints:[],evidenceLinks:[]},
    priorStressTestResult:null,
  };
}

function synthesisBrief(moduleLabel){
  return JSON.stringify({
    module:moduleLabel,verdict_label:"Synthetic",verdict:"Synthetic",
    key_discovery:"Synthetic",primary_tension:"",signal_rationale:"",
    room_should_discuss:[],most_likely_to_benefit:[],most_exposed_to_failure:[],
    non_negotiable_conditions:[],governance_implication:""
  });
}

function directorBrief(label){
  return {
    director:label,signal:"",key_finding:"Synthetic",signal_rationale:"Synthetic rationale.",
  };
}

// Runs the pipeline with Director signals supplied in order and returns the
// dominant signal each stage was given.
async function stageDominants(signalsInOrder){
  const prompts={};
  let call=0;
  const runtime={
    compressDirectorImpl:async function(label){return directorBrief(label);},
    deterministicDirectorBriefImpl:function(label){return directorBrief(label);},
    compressSynthesisImpl:async function(moduleLabel){return synthesisBrief(moduleLabel);},
    deterministicSynthesisBriefImpl:function(moduleLabel){return synthesisBrief(moduleLabel);},
    sleepImpl:async function(){},
    callClaudeImpl:async function(){
      const signal=signalsInOrder[call++];
      return signal==="NOT APPLICABLE"?NOT_APPLICABLE_OUTPUT:directorOutput(signal);
    },
    callGovernedSynthesisImpl:async function(layer,system,user){
      prompts[layer]={system:String(system||""),user:String(user||"")};
      if(layer==="surface_map") return "**Dominant Signal**\n"+((String(user||"").match(/DOMINANT SIGNAL: ([A-Z]+)/)||[])[1])+"\nSynthetic surface.";
      if(layer==="epistemic_audit") return "**Epistemic Health Score**: ADEQUATE\n"+("E".repeat(2100));
      if(layer==="cross_domain_tension_analysis") return "**Integration Signal**: MEDIUM";
      if(layer==="reality_anchor") return "**Operational Confidence**: MEDIUM";
      if(layer==="adversarial_probe") return "**The Strongest Counter-Argument**\nSynthetic.\n\n**Probe Verdict**: SIGNIFICANT GAPS";
      if(layer==="stress_test") return "**Fragility Score**: 5/10";
      if(layer==="chair") return "**Decision Brief Status**: Complete — synthetic unresolved tension\nSynthetic Chair reasoning long enough to establish a complete decision brief.";
      return "Synthetic stage output";
    },
    repairChairDecisionBoundaryImpl:async function(text){return text;},
    nowImpl:function(){return "2026-11-02T00:00:00.000Z";},
  };
  const state=await runGovernancePipeline(baseConfig(),runtime,function(){});
  const surface=(prompts.surface_map.user.match(/DOMINANT SIGNAL: ([A-Z]+)/)||[])[1];
  const probe=(prompts.adversarial_probe.system.match(/The Board's dominant signal is: ([A-Z]+)/)||[])[1];
  return {surface,probe,directorCount:call,state,prompts};
}

await check("Surface Map and Probe receive the same dominant signal on a tie",async function(){
  // Discover how many Directors this configuration runs, then build an
  // order-sensitive PROCEED/CAUTION tie with PROCEED reported first.
  const probeRun=await stageDominants(new Array(32).fill("CAUTION"));
  const n=probeRun.directorCount;
  assert.ok(n>=2,"configuration must run at least two Directors, ran "+n);
  const signals=[];
  for(let i=0;i<n;i++) signals.push(i%2===0?"PROCEED":"CAUTION");
  if(n%2===1) signals[n-1]="NOT APPLICABLE";
  const run=await stageDominants(signals);
  assert.equal(run.surface,"MIXED","Surface Map dominant");
  assert.equal(run.probe,run.surface,"Probe must be told the Surface Map's dominant signal");
  assert.equal(run.state.signalTally.dominant,"MIXED");
  assert.match(run.prompts.adversarial_probe.system,/HIGHEST VALID SIGNAL SET: PROCEED, CAUTION/);
  assert.match(run.prompts.adversarial_probe.system,/Challenge the strongest assumptions supporting each tied pathway/);
  assert.ok(run.prompts.adversarial_probe.system.includes(run.state.signalTally.proceed+" PROCEED / "+run.state.signalTally.caution+" CAUTION / "+run.state.signalTally.halt+" HALT"));
  assert.equal(run.state.signalTally.proceed,run.state.signalTally.caution);
});

await check("CAUTION/HALT tie preserves the inaction challenge and authoritative counts",async function(){
  const n=(await stageDominants(new Array(32).fill("CAUTION"))).directorCount;
  const signals=Array.from({length:n},(_,i)=>i%2===0?"CAUTION":"HALT");
  if(n%2===1) signals[n-1]="NOT APPLICABLE";
  const run=await stageDominants(signals);
  assert.equal(run.surface,"MIXED");
  assert.equal(run.probe,"MIXED");
  assert.match(run.prompts.adversarial_probe.system,/HIGHEST VALID SIGNAL SET: CAUTION, HALT/);
  assert.match(run.prompts.adversarial_probe.system,/Examine harms of inaction and distinguish conditional action from rejection/);
  assert.ok(run.prompts.adversarial_probe.system.includes("0 PROCEED / "+run.state.signalTally.caution+" CAUTION / "+run.state.signalTally.halt+" HALT"));
});

await check("Surface Map and Probe agree when no signal is parsed",async function(){
  const run=await stageDominants(new Array(32).fill("NOT APPLICABLE"));
  assert.equal(run.surface,"UNKNOWN");
  assert.equal(run.probe,run.surface);
  assert.equal(run.state.signalTally.dominant,"UNKNOWN");
  assert.match(run.prompts.surface_map.system,/zero valid parsed Director signals/);
  assert.match(run.prompts.adversarial_probe.system,/missing or unusable analytical coverage/);
  assert.match(run.prompts.adversarial_probe.system,/HIGHEST VALID SIGNAL SET: NONE/);
});

await check("E06 actual dashboard measurement and export presentation contract",async function(){
  const app=fs.readFileSync("App_FINAL.jsx","utf8");
  const start=app.indexOf("function governanceMeasurements("),end=app.indexOf("function exportFullDashboard(",start);
  assert.ok(start>=0&&end>start);
  const {measure,present}=Function("dominantSignalFromCounts",app.slice(start,end)+"\nreturn {measure:governanceMeasurements,present:governanceMeasurementPresentation};")(dominantSignalFromCounts);
  const fill=(n,s)=>Array(n).fill(s);
  const calc=(states,meta="META",chair="Chair",ep="ADEQUATE")=>measure(states.map(signal=>({signal})),meta,chair,ep);
  for(const [states,level,coverage] of [
    [fill(13,"PROCEED"),"HIGH",100],
    [[...fill(11,"PROCEED"),...fill(2,"UNDEFINED")],"HIGH",1100/13],
    [[...fill(10,"PROCEED"),...fill(3,"UNDEFINED")],"MEDIUM",1000/13],
    [[...fill(9,"PROCEED"),...fill(4,"NOT APPLICABLE")],"HIGH",100],
    [[...fill(9,"PROCEED"),...fill(4,"UNDEFINED")],"MEDIUM",900/13],
    [["PROCEED",...fill(12,"UNDEFINED")],"MEDIUM",100/13],
    [fill(13,"UNDEFINED"),"NOT ASSESSABLE",0],
    [fill(13,"NOT APPLICABLE"),"NOT ASSESSABLE",null],
    [fill(13,"FAILED"),"NOT ASSESSABLE",0],
    [fill(13,"PENDING"),"NOT ASSESSABLE",0],
    [[],"NOT ASSESSABLE",null],
    [[...fill(5,"PROCEED"),...fill(5,"HALT"),...fill(3,"NOT APPLICABLE")],"HIGH",100]
  ]){
    const m=calc(states);
    assert.equal(m.governanceLevel,level,states.join(","));
    assert.equal(m.directionalCoverage,coverage);
    assert.equal(m.aggregateSignal,dominantSignalFromCounts(m.proceedCount,m.cautionCount,m.haltCount));
    assert.equal(m.executionCompleteness,states.length?states.filter(s=>s!=="PENDING"&&s!=="FAILED").length*100/states.length:null);
  }
  assert.equal(calc([...fill(5,"PROCEED"),...fill(5,"HALT")]).aggregateSignal,"MIXED");
  assert.equal(calc([], "", "").stageCount,0);
  assert.equal(calc(["PROCEED"],"","").stageCount,1);
  assert.equal(calc(["PROCEED"],"META","").stageCount,2);
  assert.equal(calc(["PROCEED"],"META","Chair").stageCount,3);
  for(const n of [0,1,2,3]){
    const m=calc(n?["PROCEED"]:[],n>=2?"META":"",n>=3?"Chair":"");
    assert.equal(m.stageCompleteness,n*100/3);
  }
  assert.equal(calc(["PROCEED"],"","").governanceLevel,"LOW");
  assert.equal(calc(["PROCEED"],"META","").governanceLevel,"MEDIUM");
  assert.equal(calc(["PROCEED"],"","Chair").governanceLevel,"MEDIUM");
  for(const ep of ["WEAK","COMPROMISED"])assert.equal(calc(fill(13,"PROCEED"),"META","Chair",ep).governanceLevel,"MEDIUM");
  const near=present(calc([...fill(10,"PROCEED"),...fill(3,"UNDEFINED")]));
  assert.match(near.directional,/76\.92%/);
  const na=present(calc(fill(13,"NOT APPLICABLE")));
  assert.equal(na.level,"NOT ASSESSABLE");
  assert.equal(na.color,"#64748B");
  assert.equal(na.background,"#F1F5F9");
  assert.match(na.directional,/N\/A \(0\/0 applicable; 13 active; 13 NOT APPLICABLE\)/);
  assert.match(na.badgeText,/Governance heuristic: NOT ASSESSABLE/);
  assert.match(na.qualification,/Unvalidated/);
  // Actual export and JSX bind the same formatter. Capture actual export text.
  const exportEnd=app.indexOf("// --- CONSTANTS",end);
  const exportFn=Function("governanceMeasurementPresentation","govHeader","exportAsText","DIRECTORS",app.slice(end,exportEnd)+"\nreturn exportFullDashboard;")(present,()=>"",(_,s)=>{exportText=s;},Array(13).fill({}));
  let exportText="";
  const model={...calc(fill(13,"NOT APPLICABLE")),analysisMode:"FULL",fragScore:"-",signals:[],conflicts:[],assumptions:[],conditions:[],aiIntegrityScore:null};
  exportFn(model,"","","","",null,{run:false,reason:"test"});
  for(const field of ["execution","directional","stage","aggregate","level","qualification"])assert.ok(exportText.includes(na[field]),field);
  const ui=app.slice(app.indexOf("function TransparencyDashboard("));
  for(const field of ["execution","directional","stage","aggregate","badgeText","qualification"])assert.ok(ui.includes("measurement."+field),field);
  // Stress is absent from the actual calculation call and helper signature.
  assert.match(app,/governanceMeasurements\(signals,metaText,chairText,epistemicScore\)/);
  assert.doesNotMatch(app.slice(start,end),/stressText|stressOut/);
});

if(failures.length){
  failures.forEach(function(f){console.error("FAIL "+f);});
  process.exit(1);
}
console.log("L-18 shared signal tally: PASS");

