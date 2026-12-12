// Entirely invented RC2 structural fixtures; NOT derived from RC1.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {makeCompressionEvent,compressionEventRef} from "../src/runtime/compression-provenance.js";
import {compressDirectorOutput,compressSynthesisOutput} from "../src/runtime/governance-compression.js";
import {validDirectorBrief} from "./fixtures/governance-record-contracts.js";
import {createGovernanceExportBundle} from "../src/runtime/governance-export-bundle.js";
import {verifyGovernanceProvenance,parseVerificationCliArgs} from "../scripts/verify-governance-provenance-v2.mjs";
import {verifyGovernanceBundle} from "../scripts/verify-governance-bundle.mjs";

const sha=x=>crypto.createHash("sha256").update(Buffer.from(String(x),"utf8")).digest("hex");
const lived="94c5851146d849957af9610935a85f674c6ab05d";
const base="22b662999e01462fc4008446885a38df2cf735ad";
const synthesisPin="4ef27e91546aad3dd52db27e186233011c6f9230";
const comparatorPin="494152c8aebf0dc361ad5bdb357669110c5cc350";
const files={systems:"systems.md",safety:"safety.md",equity:"equity.md",lived:"lived.md",digital:"digital.md",surfacemap:"surfacemap.md",epistemic:"epistemic.md",meta:"meta.md",reality:"reality.md",probe:"probe.md",stress:"stress.md",chair:"chair.md",comparator:"comparator.md"};
const stageToKey={surface_map:"surfacemap",epistemic_audit:"epistemic",cross_domain_tension_analysis:"meta",reality_anchor:"reality",adversarial_probe:"probe",stress_test:"stress",chair:"chair",comparator:"comparator"};
const all=["systems","economics","behaviour","policy","equity","lived","digital","ethics","sovereignty","safety","physics","measurement","innovation"];
const active=["systems","safety","equity","lived","digital"];
const synthesis=["surface_map","epistemic_audit","cross_domain_tension_analysis","reality_anchor","adversarial_probe","stress_test","chair","comparator"];
const stageIds=[...active.map(x=>"director:"+x),...synthesis];
const decision="Should a public health service deploy an AI tool?";
const commitFor=file=>file==="lived.md"?lived:(file==="surfacemap.md"||file==="probe.md")?synthesisPin:file==="comparator.md"?comparatorPin:base;
const urlFor=file=>"https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+commitFor(file)+"/"+file;
const fixtureSource=file=>file==="surfacemap.md"||file==="probe.md"?fs.readFileSync(file,"utf8"):"INSTRUCTION "+file+"\n";
const sourceLoader=async(commit,file)=>{
  // Deliberately return identical bytes regardless of commit to catch false source attribution.
  if(!commit||!Object.values(files).includes(file))throw Error("unavailable");
  return fixtureSource(file);
};
function makeStage(id){
  const key=id.startsWith("director:")?id.slice(9):stageToKey[id];
  const file=files[key],sys="SYS "+id,user="USER "+id,raw="RAW "+id,output="FULL SOURCE "+id;
  return {schema:"phdss.governance-stage-provenance.v3",decision_id:"DR-RC2-SYNTHETIC-ONLY",run_type:"GOVERNANCE",stage_id:id,
    stage_kind:id.startsWith("director:")?"director":id==="comparator"?"comparator":"synthesis",
    director_id:id.startsWith("director:")?key:null,
    captured_at:"2026-11-22T00:00:00.000Z",deployment_commit:"rc2-test-build",
    instruction_commit:lived,instruction_files:[file],instruction_normalization_version:"trim_v1",
    instruction_runtime_sha256:[sha(fixtureSource(file).trim())],
    instruction_source_commits:[commitFor(file)],instruction_source_urls:[urlFor(file)],
    model:"claude-sonnet-4-6",model_settings:{max_tokens:16000,temperature:0.8,auto_continue:true},
    web_search:false,system_prompt:sys,system_prompt_sha256:sha(sys),user_message:user,user_message_sha256:sha(user),
    raw_output:raw,raw_output_sha256:sha(raw),output_transform:"synthetic_transform",
    output_capture_stage:"post_synthetic_transform",output,output_sha256:sha(output),
    status:"success",error:null,authority_repair:{required:false,attempt_count:0,outcome:"not_required"}};
}
const originalStages=stageIds.map(makeStage);
const ledger={decision_id:"DR-RC2-SYNTHETIC-ONLY",record:"Invented no-real-case decision"};
const instructionSources={};
for(const [key,file] of Object.entries(files))instructionSources[key]={file,commit:commitFor(file),url:urlFor(file)};

const events=[];
for(const s of originalStages.filter(x=>x.stage_id!=="comparator")){
  const text=JSON.stringify({synthetic_brief:s.stage_id});
  events.push(await makeCompressionEvent({event_id:"compression:"+s.stage_id+":attempt:1:request",parent_stage_id:s.stage_id,
    compression_kind:s.stage_kind==="director"?"director":"synthesis",mode:"model",phase:"request",attempt_index:1,
    captured_at:"2026-11-22T00:00:00.000Z",status:"pending",selected:false,
    source_output:s.output,system_prompt:"Compress "+s.stage_id,user_message:"Source: "+s.output}));
  events.push(await makeCompressionEvent({event_id:"compression:"+s.stage_id+":attempt:1:result",parent_stage_id:s.stage_id,
    compression_kind:s.stage_kind==="director"?"director":"synthesis",mode:"model",phase:"result",attempt_index:1,
    captured_at:"2026-11-22T00:00:01.000Z",status:"success",selected:true,
    source_output:s.output,system_prompt:"Compress "+s.stage_id,user_message:"Source: "+s.output,
    raw_response:text,final_response:text}));
}
const manifest={
 schema:"phdss.governance-provenance.v2",decision_id:ledger.decision_id,run_type:"GOVERNANCE",
 captured_at:"2026-11-22T00:00:00.000Z",deployment_commit:"rc2-test-build",
 instruction_commit:lived,instruction_sources:instructionSources,instruction_normalization_version:"trim_v1",
 analysis_mode:"CORE",decision_text:decision,chair_selected_directors:[],model:"claude-sonnet-4-6",
 model_settings:{max_tokens:16000,temperature:0.8,auto_continue:true},web_search:false,public_web_search:false,
 session_evidence_count:0,director_embedded_evidence_counts:{},active_directors:active,
 omitted_directors:all.filter(x=>!active.includes(x)),
 stages:originalStages.map(r=>({stage_id:r.stage_id,status:r.status,output_sha256:r.output_sha256})),
 compression_events:await Promise.all(events.map(compressionEventRef)),
 compression_results:events.filter(e=>e.selected).map(e=>({parent_stage_id:e.parent_stage_id,brief_sha256:e.final_response_sha256})),
 final_ledger_sha256:sha(JSON.stringify(ledger))
};
const valid=await verifyGovernanceProvenance({manifest,stageRecords:originalStages,compressionEvents:events,sourceLoader,expectedDeployment:"rc2-test-build"});
assert.equal(valid.run_provenance_status,"VALID",JSON.stringify(valid.failures));
const bundle=await createGovernanceExportBundle({manifest,stages:originalStages,compression_events:events,ledger_record:ledger});
const bundled=await verifyGovernanceBundle({bundle,sourceLoader,expectedDeployment:"rc2-test-build"});
assert.equal(bundled.status,"VALID",JSON.stringify(bundled.errors));
assert.equal(bundled.checked_files,2+originalStages.length+events.length);

const mutate=fn=>{
  const value=structuredClone(bundle);
  fn(value);
  return value;
};
const verify=async(value)=>verifyGovernanceBundle({bundle:value,sourceLoader,expectedDeployment:"rc2-test-build"});
async function invalid(name,value,pattern){
  const v=await verify(value);
  assert.equal(v.status,"INVALID",name);
  assert.match(JSON.stringify(v.errors),pattern,name);
}
const refreshInventory=value=>{
  value.inventory.files=value.inventory.files.filter(x=>Object.hasOwn(value.files,x.path));
  for(const entry of value.inventory.files){
    const json=JSON.stringify(value.files[entry.path]);
    entry.sha256=sha(json);entry.utf8_bytes=Buffer.byteLength(json,"utf8");
  }
  value.inventory.file_count=value.inventory.files.length;
  value.inventory_sha256=sha(JSON.stringify(value.inventory));
};
await invalid("missing stage",mutate(b=>{delete b.files["stages/director_systems.json"];}),/missing|inventory/);
await invalid("missing compression event",mutate(b=>{
  delete b.files["compression/compression_director_systems_attempt_1_request.json"];
  refreshInventory(b);
}),/bundle file set|missing/);
await invalid("tampered response",mutate(b=>{
  b.files["compression/compression_director_systems_attempt_1_result.json"].raw_response="altered";
  refreshInventory(b);
}),/compression event hash mismatch/);
await invalid("tampered stage prompt",mutate(b=>{
  b.files["stages/director_systems.json"].system_prompt="ALTERED";
  refreshInventory(b);
}),/system prompt hash mismatch/);
await invalid("same bytes, wrong source commit",mutate(b=>{
  const r=b.files["stages/director_systems.json"];
  r.instruction_source_commits[0]="another-commit-with-identical-bytes";
  r.instruction_source_urls[0]="https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@another-commit-with-identical-bytes/systems.md";
  b.files["manifest.json"].instruction_sources.systems.commit=r.instruction_source_commits[0];
  b.files["manifest.json"].instruction_sources.systems.url=r.instruction_source_urls[0];
  refreshInventory(b);
}),/source commit attribution mismatch/);
// The current verifier must reject the old pin even if returned bytes are equal.
// Historical verification uses an explicit externally established source policy.
const historical=mutate(b=>{
  for(const [stage,key] of [["surface_map","surfacemap"],["adversarial_probe","probe"]]){
    const record=b.files["stages/"+stage+".json"];
    record.instruction_source_commits[0]=base;
    record.instruction_source_urls[0]="https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+base+"/"+key+".md";
    b.files["manifest.json"].instruction_sources[key].commit=base;
    b.files["manifest.json"].instruction_sources[key].url=record.instruction_source_urls[0];
  }
  refreshInventory(b);
});
await invalid("same bytes at superseded pins",historical,/source commit attribution mismatch/);
const historicalProof=await verifyGovernanceBundle({bundle:historical,sourceLoader,expectedDeployment:"rc2-test-build",expectedInstructionSources:{"surfacemap.md":base,"probe.md":base}});
assert.equal(historicalProof.status,"VALID",JSON.stringify(historicalProof.errors));

// R04: the predecessor rehearsal uses only the superseded Comparator baseline.
// Independent historical policy is necessary even when source bytes match.
const priorComparator=mutate(b=>{
  const record=b.files["stages/comparator.json"];
  record.instruction_source_commits[0]=base;
  record.instruction_source_urls[0]="https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+base+"/comparator.md";
  b.files["manifest.json"].instruction_sources.comparator={file:"comparator.md",commit:base,url:record.instruction_source_urls[0]};
  refreshInventory(b);
});
await invalid("superseded Comparator pin with identical bytes",priorComparator,/source commit attribution mismatch/);
const priorProof=await verifyGovernanceBundle({bundle:priorComparator,sourceLoader,expectedDeployment:"rc2-test-build",expectedInstructionSources:{"comparator.md":base}});
assert.equal(priorProof.status,"VALID",JSON.stringify(priorProof.errors));
await invalid("missing Comparator source pin",mutate(b=>{
  b.files["stages/comparator.json"].instruction_source_commits=[];
  refreshInventory(b);
}),/source attribution incomplete/);
await invalid("substituted Comparator instruction",mutate(b=>{
  const r=b.files["stages/comparator.json"];
  r.instruction_files=["chair.md"];r.instruction_runtime_sha256=[sha(fixtureSource("chair.md").trim())];
  r.instruction_source_commits=[base];r.instruction_source_urls=[urlFor("chair.md")];
  refreshInventory(b);
}),/Comparator instruction file missing or substituted/);
await invalid("missing Comparator manifest source",mutate(b=>{
  delete b.files["manifest.json"].instruction_sources.comparator;refreshInventory(b);
}),/loaded source record mismatch/);
const badOverride=await verifyGovernanceBundle({bundle:priorComparator,sourceLoader,expectedDeployment:"rc2-test-build",expectedInstructionSources:{"comparator.md":lived}});
assert.equal(badOverride.status,"INVALID");
assert.match(JSON.stringify(badOverride.errors),/invalid historical Comparator source expectation/);

// R2-4: exercise both actual CLI entry points offline. The preload returns
// synthetic source bytes at any requested commit; source attribution still
// must pass independently, and no network or model call is made.
const cliDir=fs.mkdtempSync(path.join(os.tmpdir(),"phdss-e05-"));
try{
  const policy=path.join(cliDir,"expected.json");
  const bundlePath=path.join(cliDir,"bundle.json");
  const manifestPath=path.join(cliDir,"manifest.json");
  const stageDir=path.join(cliDir,"stages");
  const preload=path.join(cliDir,"offline-fetch.mjs");
  fs.mkdirSync(stageDir);
  const policyMap={"surfacemap.md":base,"probe.md":base};
  fs.writeFileSync(policy,JSON.stringify(policyMap));
  fs.writeFileSync(bundlePath,JSON.stringify(historical));
  // Standalone CLI accepts the historical v1 manifest form. A v2 bundle
  // needs its compression sidecars and must use the bundle CLI.
  const legacyManifest={...historical.files["manifest.json"],schema:"phdss.governance-provenance.v1"};
  fs.writeFileSync(manifestPath,JSON.stringify(legacyManifest));
  for(const [name,value] of Object.entries(historical.files)){
    if(name.startsWith("stages/"))fs.writeFileSync(path.join(stageDir,path.basename(name)),JSON.stringify(value));
  }
  const bytes=Object.fromEntries(Object.values(files).map(file=>[file,fixtureSource(file)]));
  fs.writeFileSync(preload,"const bytes="+JSON.stringify(bytes)+";\nglobalThis.fetch=async url=>{const file=String(url).split('/').pop();return {ok:Object.hasOwn(bytes,file),text:async()=>bytes[file]};};\n");
  assert.deepStrictEqual(parseVerificationCliArgs([bundlePath,"--expected-sources",policy],2).expectedInstructionSources,policyMap);
  assert.equal(parseVerificationCliArgs([bundlePath],2).expectedInstructionSources,null);
  const comparatorPolicy=path.join(cliDir,"comparator-policy.json");
  fs.writeFileSync(comparatorPolicy,JSON.stringify({"comparator.md":base}));
  assert.deepStrictEqual(parseVerificationCliArgs([bundlePath,"--expected-sources",comparatorPolicy],2).expectedInstructionSources,{"comparator.md":base});
  fs.writeFileSync(comparatorPolicy,JSON.stringify({"comparator.md":lived}));
  assert.throws(()=>parseVerificationCliArgs([bundlePath,"--expected-sources",comparatorPolicy],2),/invalid historical source expectation/);

  for(const [script,args,statusKey] of [
    ["scripts/verify-governance-bundle.mjs",[bundlePath,"rc2-test-build"],"status"],
    ["scripts/verify-governance-provenance-v2.mjs",[manifestPath,stageDir,"rc2-test-build"],"run_provenance_status"]
  ]){
    const run=(extra=[])=>spawnSync(process.execPath,["--import",preload,script,...args,...extra],{encoding:"utf8"});
    const current=run();
    assert.equal(current.status,1,current.stderr+current.stdout);
    assert.match(current.stdout,/source commit attribution mismatch/);
    const old=run(["--expected-sources",policy]);
    assert.equal(old.status,0,old.stderr+old.stdout);
    assert.equal(JSON.parse(old.stdout)[statusKey],"VALID");
    const malformed=run(["--expected-sources"]);
    assert.equal(malformed.status,2,malformed.stderr+malformed.stdout);
    const bad=path.join(cliDir,"bad.json");
    fs.writeFileSync(bad,JSON.stringify({"systems.md":base}));
    assert.equal(run(["--expected-sources",bad]).status,2);
    fs.writeFileSync(bad,JSON.stringify({"probe.md":"not-a-sha"}));
    assert.equal(run(["--expected-sources",bad]).status,2);
    fs.writeFileSync(bad,JSON.stringify({"surfacemap.md":synthesisPin,"probe.md":base}));
    const wrong=run(["--expected-sources",bad]);
    assert.equal(wrong.status,1);
    assert.match(wrong.stdout,/source commit attribution mismatch/);
  }
} finally{fs.rmSync(cliDir,{recursive:true,force:true});}
const badNewPin=mutate(b=>{
  const record=b.files["stages/surface_map.json"];
  record.instruction_source_commits[0]=lived;
  record.instruction_source_urls[0]="https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+lived+"/surfacemap.md";
  b.files["manifest.json"].instruction_sources.surfacemap.commit=lived;
  b.files["manifest.json"].instruction_sources.surfacemap.url=record.instruction_source_urls[0];
  refreshInventory(b);
});
await invalid("same bytes at wrong new synthesis pin",badNewPin,/source commit attribution mismatch/);
await invalid("missing selected brief",mutate(b=>{
  b.files["manifest.json"].compression_results=b.files["manifest.json"].compression_results.filter(x=>x.parent_stage_id!=="chair");
  refreshInventory(b);
}),/missing consumed brief hash/);
await invalid("wrong selected brief",mutate(b=>{
  b.files["manifest.json"].compression_results.find(x=>x.parent_stage_id==="chair").brief_sha256=sha("wrong");
  refreshInventory(b);
}),/selected compression output differs/);
// The actual model-facing compressor must record request BEFORE each invocation.
const observed=[];
let modelCalls=0;
const brief=await compressDirectorOutput("Safety","Synthetic complete Director analysis.\n**Recommendation Signal**: HALT — synthetic rationale.",{
  stageId:"safety",
  apiCallImpl:async function(){modelCalls++;return {text:modelCalls===1?"{}":JSON.stringify(validDirectorBrief)};},
  onCompressionProvenance:async event=>{observed.push(event);}
});
assert.equal(modelCalls,2);
assert.equal(observed.length,4);
assert.deepEqual(observed.map(x=>[x.phase,x.status,x.selected]),[
  ["request","pending",false],["result","rejected",false],
  ["request","pending",false],["result","success",true]
]);
assert.equal(observed[0].system_prompt_sha256,observed[1].system_prompt_sha256);
assert.equal(observed[0].user_message_sha256,observed[1].user_message_sha256);
assert.equal(sha(brief),observed[3].final_response_sha256);

// A provenance failure before dispatch must fail closed, with no model call.
let unsafeCalls=0;
await assert.rejects(compressDirectorOutput("Safety","Synthetic full analysis",{
  stageId:"safety",
  apiCallImpl:async function(){unsafeCalls++;return {text:JSON.stringify(validDirectorBrief)};},
  onCompressionProvenance:async function(){throw new Error("pre-call provenance unavailable");}
}),/pre-call provenance unavailable/);
assert.equal(unsafeCalls,0,"do not issue a model request without its provenance request record");

const synthEvents=[];
await compressSynthesisOutput("Decision Surface Map","Synthetic synthesis full analysis",{
  apiCallImpl:async function(){return {text:"{}"};},
  onCompressionProvenance:async event=>{synthEvents.push(event);}
});
assert.equal(synthEvents.length,5,"two model requests/results and one deterministic fallback");
assert.deepEqual(synthEvents.map(x=>x.phase),["request","result","request","result","fallback"]);
assert.equal(synthEvents.at(-1).selected,true);
assert.equal(synthEvents.at(-1).status,"fallback");

await invalid("missing pre-call request",mutate(b=>{
  delete b.files["compression/compression_director_systems_attempt_1_request.json"];
  refreshInventory(b);
}),/bundle file set/);
await invalid("reordered request/result",mutate(b=>{
  const refs=b.files["manifest.json"].compression_events;
  const a=refs.findIndex(x=>x.event_id==="compression:director:systems:attempt:1:request");
  const z=refs.findIndex(x=>x.event_id==="compression:director:systems:attempt:1:result");
  [refs[a],refs[z]]=[refs[z],refs[a]];
  refreshInventory(b);
}),/missing or out-of-order compression attempt/);


// R96-3: preserve defective-run evidence even when provenance cannot validate.
// The independent verifier still rejects, but an investigator receives the
// original incomplete components, inventory and explicit failure codes.
const brokenManifest=structuredClone(manifest);
brokenManifest.compression_results=brokenManifest.compression_results.filter(x=>x.parent_stage_id!=="chair");
const retained=await createGovernanceExportBundle({
  manifest:brokenManifest,stages:originalStages,compression_events:events,
  ledger_record:{decision_id:ledger.decision_id,record:"Conflicting invented Ledger result"}
});
assert.equal(retained.status,"INCOMPLETE/INVALID");
assert.equal(retained.export_validation.status,"INCOMPLETE/INVALID");
assert.ok(retained.export_validation.checks.some(x=>x.code==="LEDGER_HASH_MISMATCH"));
assert.ok(retained.export_validation.checks.some(x=>x.code==="SELECTED_BRIEF_CHAIN_INCOMPLETE"));
assert.equal(retained.files["manifest.json"].compression_results.length,manifest.compression_results.length-1);
assert.equal(retained.files["stages/chair.json"].stage_id,"chair");
assert.ok(retained.files["compression/compression_chair_attempt_1_result.json"]);
const retainedResult=await verifyGovernanceBundle({bundle:retained,sourceLoader});
assert.equal(retainedResult.status,"INVALID");
assert.match(JSON.stringify(retainedResult.errors),/export reports incomplete\/invalid/);

const missingStage=await createGovernanceExportBundle({
  manifest,stages:originalStages.filter(x=>x.stage_id!=="chair"),
  compression_events:events,ledger_record:ledger
});
assert.equal(missingStage.status,"INCOMPLETE/INVALID");
assert.ok(missingStage.export_validation.checks.some(x=>x.code==="BUNDLE_FILE_SET_MISMATCH"));
assert.equal(await verifyGovernanceBundle({bundle:missingStage,sourceLoader}).then(x=>x.status),"INVALID");

const interrupted=await createGovernanceExportBundle({
  manifest:null,stages:{orphan:{stage_id:"orphan",status:"failed",error:"Invented interruption"}},
  compression_events:[],ledger_record:null
});
assert.equal(interrupted.status,"INCOMPLETE/INVALID");
assert.equal(interrupted.files["stages/orphan.json"].error,"Invented interruption");
assert.ok(interrupted.inventory.file_count>=3);
assert.equal(await verifyGovernanceBundle({bundle:interrupted,sourceLoader}).then(x=>x.status),"INVALID");

// Duplicate/colliding records must be retained, not overwritten during export.
const duplicated=await createGovernanceExportBundle({
  manifest,stages:[...originalStages,structuredClone(originalStages[0])],
  compression_events:events,ledger_record:ledger
});
assert.equal(duplicated.status,"INCOMPLETE/INVALID");
assert.ok(duplicated.export_validation.checks.some(x=>x.code==="DUPLICATE_COMPONENT"));
assert.ok(Object.keys(duplicated.files).some(x=>x.includes("__duplicate_1.json")));

console.log("RC2 compressed-call, composite-source and single-bundle independent verification: PASS");
