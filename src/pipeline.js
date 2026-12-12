import { STRESS_KEYWORDS, RUNTIME_CONTRACT, LEDGER_SCHEMA } from "./constants.js";
import { DIRECTORS } from "./registry.js";
import { resolveActiveDirectors } from "./governance-rules.js";
import { safeMatch, findSignal, extractFirstJsonObject } from "./parsers.js";
import { tallyDirectorSignals, classifyDirectorSignal } from "./signal-tally.js";
import { stripCalibrationBleed, deduplicateSections } from "./text-utils.js";
import { buildCoverageNote } from "./coverage.js";
import {
  directorSystem,
  metaSystem,
  surfaceMapperSystem,
  realityAnchorSystem,
  stressSystem,
  chairSystem,
  epistemicAuditorSystem,
  adversarialProbeSystem,
  comparatorJsonSystem,
} from "./prompt-builders.js";
import { authorityBoundaryPrompt, assessAuthorityBoundary } from "./authority-contract.js";
import { INSTRUCTION_COMMIT } from "./runtime/instruction-loader.js";
import { compressionEventRef, emitCompressionEvent } from "./runtime/compression-provenance.js";
import { apiCall, callClaude_synthesis } from "./runtime/anthropic-client.js";
import { isValidDirectorBriefText } from "./governance-record-contract.js";
import {
  createGovernanceStageRequest,
  finalizeGovernanceStage,
  createSkippedGovernanceStage,
  createGovernanceManifest,
  sha256Text,
} from "./runtime/governance-provenance.js";
import {
  compressDirectorOutput,
  deterministicDirectorBrief,
  compressSynthesisOutput,
  deterministicSynthesisBrief,
  formatBriefForSynthesis,
  directorSynthesisInputKind,
  synthesisLayerForModule,
} from "./runtime/governance-compression.js";

// R03: local conservative request-size guard, not a provider token count.
// Sonnet 4.6 is documented with a 1M-token context window. Limit initial
// affected system+user payload to 500k serialized UTF-8 bytes, leaving
// substantial headroom for the existing 16k output, two continuations,
// authority repairs, framing and tokenization uncertainty. No new API call.
// Provider-side token accounting / web tool output remains unverified.
export const FALLBACK_INPUT_BYTE_LIMIT=500000;
export function checkFallbackInputBudget(systemPrompt,userPrompt){
  const bytes=new TextEncoder().encode(JSON.stringify({system:systemPrompt,messages:[{role:"user",content:userPrompt}]})).length;
  if(bytes>FALLBACK_INPUT_BYTE_LIMIT)throw new Error("R03_INPUT_BUDGET_BLOCKED: full-source request not dispatched ("+bytes+" UTF-8 bytes; local guard "+FALLBACK_INPUT_BYTE_LIMIT+"); no source truncated");
  return bytes;
}
const FULL_SOURCE_CONSUMERS=new Set(["surface_map","epistemic_audit","cross_domain_tension_analysis","reality_anchor","adversarial_probe"]);

export const MANDATORY_SYNTHESIS_STAGES = Object.freeze([
  "surface_map",
  "epistemic_audit",
  "meta",
  "probe",
  "chair",
]);

export const DEGRADABLE_SYNTHESIS_STAGES = Object.freeze([
  "reality_anchor",
  "stress",
  "comparator",
]);

function errorText(error) {
  return error && error.message ? error.message : String(error);
}

function stageStatusRecord(status,error,reason) {
  var record={status:status};
  if(error) record.error=errorText(error);
  if(reason) record.reason=String(reason);
  return record;
}

function inferSynthesisStageStatus(input,hasChair) {
  if(input.synthesisStageStatus) return input.synthesisStageStatus;
  return {
    surface_map:stageStatusRecord(input.surfaceMapOut?"success":"failed"),
    epistemic_audit:stageStatusRecord(input.epistemicOut?"success":"failed"),
    meta:stageStatusRecord(input.metaOut?"success":"failed"),
    reality_anchor:stageStatusRecord(input.realityAnchorOut?"success":"failed"),
    probe:stageStatusRecord(input.probeOut?"success":"failed"),
    stress:stageStatusRecord(input.stressResult&&input.stressResult.run?(input.stressOut?"success":"failed"):"skipped"),
    chair:stageStatusRecord(hasChair?"success":"failed"),
    comparator:stageStatusRecord(input.comparatorData?"success":"failed"),
  };
}

export function classifySessionGovernanceStatus(input) {
  var hasChair=input.hasChair===true;
  var stageStatus=inferSynthesisStageStatus(input,hasChair);
  var failedMandatory=MANDATORY_SYNTHESIS_STAGES.filter(function(stage){
    return !stageStatus[stage]||stageStatus[stage].status!=="success";
  });
  var failedDegradable=DEGRADABLE_SYNTHESIS_STAGES.filter(function(stage){
    return stageStatus[stage]&&stageStatus[stage].status==="failed";
  });
  if(failedMandatory.length>0) return "INCOMPLETE_MANDATORY_SYNTHESIS_FAILURE";
  if(!hasChair) return "INCOMPLETE";
  if(failedDegradable.length>0) return "COMPLETE_DEGRADED";
  if((input.failedDirectorCount||0)>0) return "COMPLETE_PARTIAL_EVIDENCE";
  return "COMPLETE";
}

// E07: named fields and lexical cues are deliberately different evidence classes.
// Within categories: input order for Directors, first textual match for cues,
// STRESS_KEYWORDS array order for decision text.
function stressFieldValues(text,labelPattern,allowMarkdownPrefix=false) {
  // E08/G-2: tolerate ordinary Markdown markers only for conservative
  // Director signal-field cues, not for confirmed named verdict parsing.
  const lines=String(text||"").split(/\r?\n/).map(line=>allowMarkdownPrefix
    ?line.replace(/^\s*(?:(?:>\s*|[-+*]\s+|\d+[.)]\s+))+/,""):line);
  const pattern=new RegExp("^\\s*(?:\\*\\*)?"+labelPattern+"(?:\\*\\*)?\\s*:?\\s*(?:\\*\\*)?\\s*(.*)$","i");
  const values=[];
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(pattern);
    if(!m)continue;
    const inline=m[1].trim();
    values.push(inline||String(lines[i+1]||"").trim());
  }
  return values;
}
function stressNamedVerdict(text,label,permitted) {
  const fields=stressFieldValues(text,label+"(?=\\s|:|\\*|$)");
  if(!fields.length)return null;
  const values=fields.map(field=>{
    const match=field.match(/^\[?\*{0,2}([A-Z]+(?: [A-Z]+)*)\*{0,2}\]?(?=\s*(?:[—–:;,.!-]|$))/);
    const value=match&&match[1];
    return permitted.includes(value)?value:null;
  });
  return values.every(v=>v!==null&&v===values[0])?values[0]:null;
}
function stressLexicalReason(source,text,pattern) {
  const match=String(text||"").match(pattern);
  return match?"Lexical "+source+" cue: '"+match[0]+"' (polarity and meaning unverified)":null;
}
export function shouldRunStressTest(mode, decisionText, activeDirectorOutputs, surfaceMapOut, epistemicOut, probeOut, realityAnchorOut) {
  if(mode==="FULL")return {run:true,reason:"FULL mode — stress test always runs"};
  const outputs=activeDirectorOutputs||[];
  const tally=tallyDirectorSignals(outputs);
  const run=reason=>({run:true,reason});
  if(tally.halt>=1)return run(tally.halt+" director(s) signalled HALT");
  if(tally.caution>=2)return run(tally.caution+" directors signalled CAUTION");
  const epistemic=stressNamedVerdict(epistemicOut,"Epistemic Health Score",["STRONG","ADEQUATE","WEAK","COMPROMISED"]);
  if(epistemic==="WEAK"||epistemic==="COMPROMISED")return run("Confirmed Epistemic Health Score: "+epistemic);
  const probe=stressNamedVerdict(probeOut,"Probe Verdict",["BOARD REASONING SOUND","SIGNIFICANT GAPS","CONCLUSION CHALLENGED"]);
  if(probe==="SIGNIFICANT GAPS"||probe==="CONCLUSION CHALLENGED")return run("Confirmed Probe Verdict: "+probe);
  const classified=outputs.map(r=>({output:String(r?.output||""),state:classifyDirectorSignal(r?.output)}));
  for(const r of classified){
    if(r.state!=="UNDEFINED")continue;
    const fields=stressFieldValues(r.output,"Recommendation Signal(?:\\s*\\([^\\r\\n)]*\\))?(?=\\s|:|\\*|$)",true);
    for(const field of fields){
      const cue=field.match(/\b(?:HALT|CAUTION)\b/i);
      if(cue)return run("Ambiguous Director signal-field cue: '"+cue[0]+"' (not a confirmed directional signal)");
    }
  }
  for(const r of classified){
    if(r.state==="FAILED")continue;
    // Legacy headings are lexical evidence only, never directional counts.
    // A single confirmed CAUTION is not itself a lexical escalation.
    const heading=r.output.match(/^\s*\*\*(HALT|CAUTION)\*\*/im);
    if(heading&&!(r.state==="CAUTION"&&heading[1].toUpperCase()==="CAUTION")){
      return run("Lexical Director risk heading: '"+heading[1]+"' (polarity and meaning unverified)");
    }
  }
  for(const [source,output,pattern] of [
    // E08/G-1: restore historical substring sensitivity for these three
    // sources; lexical reasons do not assert a confirmed adverse finding.
    ["Epistemic",epistemicOut,/(?:WEAK|COMPROMISED)/i],
    ["Probe",probeOut,/\b(?:SIGNIFICANT GAPS|CONCLUSION CHALLENGED)\b/i],
    ["Surface Map",surfaceMapOut,/(?:high tension|highly contested|significant fragility|fragility hotspot)/i],
    ["Reality Anchor",realityAnchorOut,/(?:capability mismatch|capacity gap|implementation gap|not ready|insufficient capacity)/i]
  ]){
    const reason=stressLexicalReason(source,output,pattern);
    if(reason)return run(reason);
  }
  const lower=String(decisionText||"").toLowerCase();
  for(const keyword of STRESS_KEYWORDS){
    if(lower.includes(keyword))return run("Decision text contains stress trigger: '"+keyword+"'");
  }
  return {run:false,reason:"No stress triggers detected"};
}

function runtimeApiCall(runtime) {
  return runtime && runtime.apiCallImpl ? runtime.apiCallImpl : apiCall;
}

function runtimeClaude(runtime) {
  return runtime && runtime.callClaudeImpl ? runtime.callClaudeImpl : callClaude_synthesis;
}

function runtimeSleep(runtime) {
  return runtime && runtime.sleepImpl
    ? runtime.sleepImpl
    : function(ms){ return new Promise(function(resolve){ setTimeout(resolve,ms); }); };
}

function runtimeFetch(runtime) {
  if (runtime && runtime.fetchImpl) return runtime.fetchImpl;
  if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") return globalThis.fetch.bind(globalThis);
  throw new Error("fetch is unavailable");
}

function runtimeNow(runtime) {
  return runtime && runtime.nowImpl ? runtime.nowImpl() : new Date().toISOString();
}

function boundedAuthorityClause(clause) {
  var value=String(clause||"").replace(/\s+/g," ").trim();
  return value.length>600?value.substring(0,597)+"...":value;
}

function emitAuthorityRepairTelemetry(runtime,event) {
  if(!runtime||typeof runtime.onAuthorityRepairEvent!=="function") return;
  try { runtime.onAuthorityRepairEvent(Object.assign({},event)); } catch(e) {}
}

export function authorityViolationMessage(layer,assessment,attemptCount) {
  var clause=boundedAuthorityClause(assessment&&assessment.clause);
  return layer+" authority boundary violation persisted after "+attemptCount+" repair attempt"+(attemptCount===1?"":"s")+": "+((assessment&&assessment.reason)||"UNKNOWN")+(clause?" | Offending clause: "+clause:"");
}

export async function enforceSynthesisAuthority(layer,text,systemPrompt,userPrompt,runtime) {
  if(!text) return text;
  var current=stripCalibrationBleed(text);
  var assessment=assessAuthorityBoundary(layer,current);
  if(!assessment.violates) return current;

  var initialAssessment=assessment;
  var initialClause=boundedAuthorityClause(initialAssessment.clause);

  for(var attempt=1;attempt<=2;attempt++) {
    var offendingClause=String(assessment.clause||"").replace(/\s+/g," ").trim();
    var repairSystem=systemPrompt+authorityBoundaryPrompt(layer)+
      "\n\nBOUNDARY REPAIR ATTEMPT "+attempt+" OF 2: The prior draft crossed the PHDSS authority boundary ("+assessment.reason+")."+
      (offendingClause?" The exact offending clause is: \""+offendingClause.substring(0,800)+"\".":"")+
      " Rewrite only as needed to remove adjudication while preserving the analytical substance. Preserve source-grounded findings, signals, constraints, conditions, tensions, uncertainty, pathway descriptions, section structure, and numeric values. Do not select, rank, resolve, approve, reject, defer, pilot, prefer, or choose an institutional pathway. Do not use retired decision vocabulary. Legitimate external constraint reporting may remain. Preserve the original output format exactly; if the input is JSON, return valid JSON only.";
    var repairUser=userPrompt+"\n\nPRIOR OUTPUT TO REPAIR:\n"+current+
      "\n\nREPAIR REQUIREMENT: Rewrite the offending clause into non-adjudicative analytical language. Do not merely remove a keyword while preserving the same institutional choice.";
    var raw=await runtimeApiCall(runtime)(repairSystem,repairUser,false);
    current=stripCalibrationBleed(raw.text||"");
    assessment=assessAuthorityBoundary(layer,current);
    if(!assessment.violates) {
      emitAuthorityRepairTelemetry(runtime,{
        layer:layer,
        initial_violation_reason:initialAssessment.reason,
        attempt_count:attempt,
        outcome:"repaired",
        offending_clause_excerpt:initialClause,
        final_violation_reason:null,
        final_offending_clause_excerpt:null,
      });
      return current;
    }
  }

  emitAuthorityRepairTelemetry(runtime,{
    layer:layer,
    initial_violation_reason:initialAssessment.reason,
    attempt_count:2,
    outcome:"failed",
    offending_clause_excerpt:initialClause,
    final_violation_reason:assessment.reason||null,
    final_offending_clause_excerpt:boundedAuthorityClause(assessment.clause)||null,
  });
  throw new Error(authorityViolationMessage(layer,assessment,2));
}

export async function callGovernedSynthesis(layer,systemPrompt,userPrompt,autoContinue,useWeb,runtime) {
  var governedSystem=systemPrompt+authorityBoundaryPrompt(layer);
  var output=await runtimeClaude(runtime)(governedSystem,userPrompt,autoContinue,useWeb);
  return enforceSynthesisAuthority(layer,output,governedSystem,userPrompt,runtime);
}

// Like callGovernedSynthesis but returns {output, rawOutput} for provenance.
// rawOutput: the model response text before any transform or authority repair.
// output: the final text after stripCalibrationBleed and any authority-repair passes.
export async function callGovernedSynthesisWithRaw(layer,systemPrompt,userPrompt,autoContinue,useWeb,runtime) {
  var governedSystem=systemPrompt+authorityBoundaryPrompt(layer);
  var rawOutput=String(await runtimeClaude(runtime)(governedSystem,userPrompt,autoContinue,useWeb)||"");
  var output=await enforceSynthesisAuthority(layer,rawOutput,governedSystem,userPrompt,runtime);
  return {output:output,rawOutput:rawOutput};
}

export function chairDecisionBoundaryLeak(text) {
  return assessAuthorityBoundary("chair",text).violates;
}

export async function repairChairDecisionBoundary(text, systemPrompt, userPrompt, runtime) {
  return enforceSynthesisAuthority("chair",text,systemPrompt,userPrompt,runtime);
}

export function validateComparatorSchema(parsed) {
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed)){
    throw new Error("Comparator schema invalid: expected JSON object");
  }
  if(parsed.schema_version!==LEDGER_SCHEMA){
    throw new Error("Comparator schema mismatch: expected "+LEDGER_SCHEMA+" but received "+String(parsed.schema_version||"missing"));
  }
  if(Object.prototype.hasOwnProperty.call(parsed,"next_actions_30_60_90")){
    throw new Error("Comparator schema invalid: retired next_actions_30_60_90 field present");
  }
  var chair=parsed.chair_resolution;
  if(!chair||typeof chair!=="object"||Array.isArray(chair)){
    throw new Error("Comparator schema invalid: chair_resolution object missing");
  }
  if(Object.prototype.hasOwnProperty.call(chair,"recommendation")){
    throw new Error("Comparator schema invalid: retired chair_resolution.recommendation field present");
  }
  if(typeof chair.decision_brief_status!=="string"){
    throw new Error("Comparator schema invalid: chair_resolution.decision_brief_status missing");
  }
  var monitoring=parsed.monitoring_triggers_30_60_90;
  if(!monitoring||typeof monitoring!=="object"||Array.isArray(monitoring)){
    throw new Error("Comparator schema invalid: monitoring_triggers_30_60_90 object missing");
  }
  ["days_0_30","days_31_60","days_61_90"].forEach(function(key){
    if(!Array.isArray(monitoring[key])){
      throw new Error("Comparator schema invalid: monitoring_triggers_30_60_90."+key+" must be an array");
    }
  });
  return parsed;
}

export function buildLedgerRecord(input,runtime) {
  var results=input.results||[];
  var activeDir=input.activeDir||DIRECTORS;
  var omittedDir=input.omittedDir||[];
  var mode=input.mode||"FULL";
  var failedDirs=results.filter(function(r){return /^\[Director failed:/i.test((r.output||"").trim());});
  var hasChair=!!(input.chairOut&&input.chairOut.length>50&&!/Chair failed|Director failed/i.test(input.chairOut));
  var synthesisStageStatus=inferSynthesisStageStatus(input,hasChair);
  var failedSynthesisStages=Object.keys(synthesisStageStatus).filter(function(stage){
    return synthesisStageStatus[stage]&&synthesisStageStatus[stage].status==="failed";
  });
  var failedMandatorySynthesisStages=MANDATORY_SYNTHESIS_STAGES.filter(function(stage){
    return failedSynthesisStages.indexOf(stage)!==-1||!synthesisStageStatus[stage]||synthesisStageStatus[stage].status!=="success";
  });
  var sessionGovernanceStatus=classifySessionGovernanceStatus({
    hasChair:hasChair,
    synthesisStageStatus:synthesisStageStatus,
    failedDirectorCount:failedDirs.length,
  });
  var briefMatch=(input.chairOut||"").match(/\*\*Decision Brief Status\*\*:?\s*\*{0,2}(Complete(?:\s*[—–-]\s*Partial Evidence Base)?\s*[—–-]\s*[^\n*]+)/i);
  var decisionBriefStatus=briefMatch?briefMatch[1].trim():null;
  var directorOutputs={};
  results.forEach(function(r){directorOutputs[r.id]=stripCalibrationBleed(r.output||"");});
  return {
    decision_id:input.decisionId, schema_version:LEDGER_SCHEMA, created_at:runtimeNow(runtime),
    governance_family:"GOVERNANCE",
    session_governance_status:sessionGovernanceStatus,
    synthesis_stage_status:synthesisStageStatus,
    failed_synthesis_stages:failedSynthesisStages,
    failed_mandatory_synthesis_stages:failedMandatorySynthesisStages,
    stage_errors:(input.stageErrors||[]).slice(),
    authority_repair_events:(input.authorityRepairEvents||[]).map(function(event){return Object.assign({},event);}),
    run_intensity:mode==="FULL"?"MAXIMUM":mode==="CORE"?"MINIMUM_VIABLE":"CUSTOM",
    analysis_mode:mode,
    coverage_ratio:activeDir.length+"/"+DIRECTORS.length,
    coverage_note:buildCoverageNote(mode,activeDir,DIRECTORS),
    active_directors:activeDir.map(function(d){return d.id;}),
    omitted_directors:omittedDir.map(function(d){return d.id;}),
    question:input.decision, decision_signal:input.decisionSignal, org_context:input.orgContext,
    web_search_enabled:input.webSearch, docs_loaded:(input.totalLoadedDocs||0)+((input.sessionEvidence||[]).filter(function(e){return e.content;}).length),
    proceed_count:tallyDirectorSignals(results).proceed,
    caution_count:tallyDirectorSignals(results).caution,
    halt_count:tallyDirectorSignals(results).halt,
    decision_brief_status:decisionBriefStatus,
    epistemic_score:(function(){
      var m=(input.epistemicOut||"").match(/\*\*Epistemic Health Score\*\*:?\s*(STRONG|ADEQUATE|WEAK|COMPROMISED)/i);
      if(m) return m[1].toUpperCase();
      var m2=(input.epistemicOut||"").match(/Epistemic Health Score[:\s]+(STRONG|ADEQUATE|WEAK|COMPROMISED)/i);
      if(m2) return m2[1].toUpperCase();
      return findSignal(input.epistemicOut,["STRONG","ADEQUATE","COMPROMISED","WEAK"]);
    })(),
    probe_verdict:findSignal(input.probeOut,["BOARD REASONING SOUND","SIGNIFICANT GAPS","CONCLUSION CHALLENGED"]),
    fragility_score:parseInt(safeMatch(input.stressOut,/\*\*Fragility Score\*\*:?[^\d]*(\d+)/,1))||null,
    stress_test_ran:(input.stressResult&&input.stressResult.run)||false,
    stress_test_reason:(input.stressResult&&input.stressResult.reason)||null,
    instruction_source:input.instrLoadState==="ready"?"github":input.instrLoadState==="partial"?"github_partial":"inline_fallback",
    instruction_commit:INSTRUCTION_COMMIT,
    runtime_contract:RUNTIME_CONTRACT,
    comparator:input.comparatorData||null,
    outputs:{
      directors:directorOutputs,
      surface_map:stripCalibrationBleed(input.surfaceMapOut||"")||null,
      meta:stripCalibrationBleed(input.metaOut||"")||null,
      reality_anchor:stripCalibrationBleed(input.realityAnchorOut||"")||null,
      probe:stripCalibrationBleed(input.probeOut||"")||null,
      stress:stripCalibrationBleed(input.stressOut||"")||null,
      epistemic:stripCalibrationBleed(input.epistemicOut||"")||null,
      chair:stripCalibrationBleed(input.chairOut||"")||null
    },
    structured_records:{
      directors:Object.assign({},input.dirBriefs||{}),
      synthesis:Object.assign({},input.synthesisBriefs||{})
    },
    tags:[]
  };
}

async function rescueDirectorSignal(systemPrompt,output,runtime) {
  var cOut=output;
  if (/\*\*Recommendation Signal\*\*/.test(cOut) || cOut.length<=500) return cOut;
  try {
    var rescueBody={
      model:"claude-sonnet-4-6",max_tokens:300,temperature:0.8,
      system:systemPrompt,
      messages:[
        {role:"user",content:"Decision under review: "+runtime.decision},
        {role:"assistant",content:cOut},
        {role:"user",content:"Your analysis was cut off before the closing signal line. Based solely on your analysis above, complete the output now with only: **Recommendation Signal**: [PROCEED/CAUTION/HALT] - one sentence rationale. Nothing else."}
      ]
    };
    var response=await runtimeFetch(runtime)("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(rescueBody)});
    var data=await response.json();
    var rescueText=(data.content||[]).map(function(b){return b.text||"";}).join("").trim();
    if(rescueText&&/Recommendation Signal/i.test(rescueText)) return cOut+"\n\n"+rescueText;
  } catch(e) {}
  return cOut;
}

function stageEmitter(emit,stage,loading) {
  emit("stage-loading",{stage:stage,loading:loading});
}

function makeLedgerInput(config,state,stressResult) {
  return {
    decisionId:config.decisionId,
    decision:config.decision,
    decisionSignal:config.decisionSignal,
    orgContext:config.orgContext,
    webSearch:config.webSearch,
    totalLoadedDocs:config.totalLoadedDocs,
    sessionEvidence:config.sessionEvidence,
    instrLoadState:config.instrLoadState,
    results:state.results,
    metaOut:state.metaOut,
    stressOut:state.stressOut,
    chairOut:state.chairOut,
    epistemicOut:state.epistemicOut,
    probeOut:state.probeOut,
    comparatorData:state.comparatorData,
    activeDir:state.activeDir,
    omittedDir:state.omittedDir,
    mode:config.analysisMode,
    stressResult:stressResult,
    surfaceMapOut:state.surfaceMapOut,
    realityAnchorOut:state.realityAnchorOut,
    dirBriefs:state.dirBriefs,
    synthesisBriefs:state.synthesisBriefs,
    synthesisStageStatus:state.synthesisStageStatus,
    stageErrors:state.stageErrors,
    authorityRepairEvents:state.authorityRepairEvents,
  };
}

export async function runGovernancePipeline(config,runtime,emit) {
  runtime=runtime||{};
  emit=emit||function(){};
  var sleep=runtimeSleep(runtime);
  var callClaude=runtime.callClaudeImpl||callClaude_synthesis;
  var compressDirector=runtime.compressDirectorImpl||compressDirectorOutput;
  var deterministicDirector=runtime.deterministicDirectorBriefImpl||deterministicDirectorBrief;
  var compressSynthesis=runtime.compressSynthesisImpl||compressSynthesisOutput;
  var deterministicSynthesis=runtime.deterministicSynthesisBriefImpl||deterministicSynthesisBrief;
  var authorityRepairEvents=[];
  var externalAuthorityObserver=runtime.onAuthorityRepairEvent;
  var governedRuntime=Object.assign({},runtime,{
    onAuthorityRepairEvent:function(event){
      authorityRepairEvents.push(Object.assign({},event));
      emit("authority-repair",{event:Object.assign({},event)});
      if(typeof externalAuthorityObserver==="function"){
        try { externalAuthorityObserver(Object.assign({},event)); } catch(e) {}
      }
    }
  });
  var runGoverned=runtime.callGovernedSynthesisImpl||function(layer,systemPrompt,userPrompt,autoContinue,useWeb){
    return callGovernedSynthesis(layer,systemPrompt,userPrompt,autoContinue,useWeb,governedRuntime);
  };
  // runGovernedWithRaw: returns {output, rawOutput} for provenance capture.
  // When callGovernedSynthesisImpl is injected (tests), falls back to wrapping the
  // injected impl with rawOutput=output since the injected impl owns its transforms.
  var dispatchGovernedWithRaw=runtime.callGovernedSynthesisImpl
    ? async function(layer,systemPrompt,userPrompt,autoContinue,useWeb){
        var output=await runtime.callGovernedSynthesisImpl(layer,systemPrompt,userPrompt,autoContinue,useWeb);
        return {output:output,rawOutput:output};
      }
    : function(layer,systemPrompt,userPrompt,autoContinue,useWeb){
        return callGovernedSynthesisWithRaw(layer,systemPrompt,userPrompt,autoContinue,useWeb,governedRuntime);
      };
  // Provenance request records are created by callers before this preflight.
  // A block is finalized as failed with an explicit not-dispatched error.
  // All five affected consumers share the same check.
  var fullSourceRequired=false,sourceUnavailable=false;
  async function runGovernedWithRaw(layer,systemPrompt,userPrompt,autoContinue,useWeb){
    if(FULL_SOURCE_CONSUMERS.has(layer)){
      if(sourceUnavailable)throw new Error("R03_SOURCE_UNAVAILABLE: request not dispatched; required Director source missing");
      if(fullSourceRequired)checkFallbackInputBudget(systemPrompt+authorityBoundaryPrompt(layer),userPrompt);
    }
    return dispatchGovernedWithRaw(layer,systemPrompt,userPrompt,autoContinue,useWeb);
  }
  var repairChair=runtime.repairChairDecisionBoundaryImpl||function(text,systemPrompt,userPrompt){
    return repairChairDecisionBoundary(text,systemPrompt,userPrompt,governedRuntime);
  };

  var activeDir=resolveActiveDirectors(config.analysisMode,config.decision,config.chairSelectedIds||[]);
  var omittedDir=DIRECTORS.filter(function(d){return !activeDir.some(function(a){return a.id===d.id;});});
  var state={
    activeDir:activeDir,omittedDir:omittedDir,results:[],dirBriefs:{},synthesisBriefs:{},
    metaOut:"",surfaceMapOut:"",realityAnchorOut:"",stressOut:"",chairOut:"",
    epistemicOut:"",probeOut:"",comparatorData:null,stageErrors:[],stressDecision:null,
    synthesisStageStatus:{},authorityRepairEvents:authorityRepairEvents,
    governanceProvenance:{manifest:null,stages:{},compression_events:[]}
  };

  var compressionRuntime=Object.assign({},governedRuntime,{
    onCompressionProvenance:async function(event){
      state.governanceProvenance.compression_events.push(event);
      emit("governance-compression-event",{event:event});
    }
  });

  emit("active-directors",{activeDir:activeDir,omittedDir:omittedDir});
  activeDir.forEach(function(d){emit("director-loading",{id:d.id,loading:true});});

  function setSynthesisStageStatus(stage,status,error,reason) {
    var record=stageStatusRecord(status,error,reason);
    state.synthesisStageStatus[stage]=record;
    emit("stage-status",{stage:stage,status:status,error:record.error||null,reason:record.reason||null});
    return record;
  }

  function recordStageFailure(stage,label,error) {
    var message=label+" failed: "+errorText(error);
    state.stageErrors.push(message);
    setSynthesisStageStatus(stage,"failed",error);
    return message;
  }

  async function beginProvenance(stageId,stageKind,directorId,systemPrompt,userMessage,useWeb){
    var record=await createGovernanceStageRequest({
      decision_id:config.decisionId,
      stage_id:stageId,
      stage_kind:stageKind,
      director_id:directorId||null,
      captured_at:runtimeNow(runtime),
      deployment_commit:config.deploymentCommit||"UNRECORDED",
      instruction_commit:INSTRUCTION_COMMIT,
      instructions:config.instructions||{},
      instruction_sources:config.instructionSources||{},
      auto_continue:config.autoContinue,
      web_search:!!useWeb,
      system_prompt:systemPrompt,
      user_message:userMessage
    });
    state.governanceProvenance.stages[stageId]=record;
    emit("governance-provenance-stage",{stage_id:stageId,record:record});
    return record;
  }

  // rawOutput: the model response text before any transform (null on failure/skip).
  // outputTransform: named transform sequence applied (e.g. "stripCalibrationBleed_v1").
  // outputCaptureStage: logical capture point (e.g. "post_stripCalibrationBleed_v1",
  //   "post_authority_repair", "post_authority_repair+stripCalibrationBleed_v1").
  async function finishProvenance(stageId,output,status,error,rawOutput,outputTransform,outputCaptureStage){
    var current=state.governanceProvenance.stages[stageId];
    if(!current) return null;
    var finalRecord=await finalizeGovernanceStage(current,{
      raw_output:rawOutput!=null?rawOutput:null,
      output_transform:outputTransform||null,
      output_capture_stage:outputCaptureStage||null,
      output:output,
      status:status||"success",
      error:error?errorText(error):null,
      authority_repair_events:authorityRepairEvents
    });
    state.governanceProvenance.stages[stageId]=finalRecord;
    emit("governance-provenance-stage",{stage_id:stageId,record:finalRecord});
    return finalRecord;
  }

  function skipProvenance(stageId,reason){
    var record=createSkippedGovernanceStage({
      decision_id:config.decisionId,
      stage_id:stageId,
      stage_kind:"synthesis",
      captured_at:runtimeNow(runtime),
      deployment_commit:config.deploymentCommit||"UNRECORDED",
      instruction_commit:INSTRUCTION_COMMIT,
      instruction_sources:config.instructionSources||{},
      auto_continue:config.autoContinue,
      reason:reason
    });
    state.governanceProvenance.stages[stageId]=record;
    emit("governance-provenance-stage",{stage_id:stageId,record:record});
    return record;
  }

  async function storeSynthesisBrief(key,moduleLabel,output) {
    var brief;
    try {
      brief=await compressSynthesis(moduleLabel,output,compressionRuntime);
    } catch(e) {
      brief=deterministicSynthesis(moduleLabel,output,e.message||String(e));
      await emitCompressionEvent(compressionRuntime,{event_id:"compression:"+synthesisLayerForModule(moduleLabel)+":outer_fallback",parent_stage_id:synthesisLayerForModule(moduleLabel),compression_kind:"synthesis",mode:"deterministic",attempt_index:0,status:"fallback",selected:true,source_output:output,final_response:brief,error:e.message||String(e),captured_at:runtimeNow(runtime)});
    }
    state.synthesisBriefs[key]=brief;
    emit("synthesis-brief",{key:key,brief:brief});
    return brief;
  }

  async function compressionResultRefs(){
    var output=[];
    for(const id of Object.keys(state.dirBriefs)) {
      if(typeof state.dirBriefs[id]==="string") output.push({parent_stage_id:"director:"+id,brief_sha256:await sha256Text(state.dirBriefs[id])});
    }
    var map={surfacemap:"surface_map",epistemic:"epistemic_audit",meta:"cross_domain_tension_analysis",reality:"reality_anchor",probe:"adversarial_probe",stress:"stress_test",chair:"chair"};
    for(const key of Object.keys(state.synthesisBriefs)){
      if(typeof state.synthesisBriefs[key]==="string")output.push({parent_stage_id:map[key],brief_sha256:await sha256Text(state.synthesisBriefs[key])});
    }
    return output;
  }

  try {
    var results_seq=[];
    for(var di=0;di<activeDir.length;di++){
      var dirI=activeDir[di],dirId=dirI.id;
      if(di>0) await sleep(3000);
      try {
        var sysPrompt=directorSystem(dirI,(config.docs&&config.docs[dirId])||[],config.webSearch,config.ctx,config.publicWebSearch,config.sessionEvidence,config.analysisMode,activeDir,config.instructions);
        var directorUser="Decision under review: "+config.decision;
        await beginProvenance("director:"+dirId,"director",dirId,sysPrompt,directorUser,config.webSearch||config.publicWebSearch);
        var dirOut;
        var isServerErr=function(e){return /internal server error|500|server error/i.test(e.message);};
        try { dirOut=await callClaude(sysPrompt,directorUser,config.autoContinue,config.webSearch||config.publicWebSearch); }
        catch(err1){
          if(isServerErr(err1)){
            await sleep(10000);
            try { dirOut=await callClaude(sysPrompt,directorUser,config.autoContinue,config.webSearch||config.publicWebSearch); }
            catch(err2){
              if(isServerErr(err2)){
                await sleep(15000);
                dirOut=await callClaude(sysPrompt,directorUser,config.autoContinue,config.webSearch||config.publicWebSearch);
              } else { throw err2; }
            }
          } else { throw err1; }
        }
        var rawDirOut=String(dirOut||"");
        var cOut=deduplicateSections(stripCalibrationBleed(rawDirOut));
        cOut=await rescueDirectorSignal(sysPrompt,cOut,Object.assign({},runtime,{decision:config.decision}));
        await finishProvenance("director:"+dirId,cOut,"success",null,
          rawDirOut,
          "stripCalibrationBleed_v1+deduplicateSections+rescueDirectorSignal",
          "post_stripCalibrationBleed_v1+deduplicateSections+rescueDirectorSignal"
        );
        emit("director-output",{id:dirId,output:cOut});
        emit("director-loading",{id:dirId,loading:false});
        results_seq.push(Object.assign({},dirI,{output:cOut}));
        try {
          var brief=await compressDirector(dirI.label,cOut,Object.assign({},compressionRuntime,{stageId:dirId}));
          if(!isValidDirectorBriefText(brief))throw new Error("Director Governance Brief missing or invalid");
          state.dirBriefs[dirId]=brief;
          emit("director-brief",{id:dirId,brief:brief});
        } catch(compErr) {
          try {
            var fallback=deterministicDirector(dirI.label,cOut,compErr.message||String(compErr));
            if(!isValidDirectorBriefText(fallback))throw new Error("invalid deterministic outer fallback");
            await emitCompressionEvent(compressionRuntime,{event_id:"compression:director:"+dirId+":outer_fallback",parent_stage_id:"director:"+dirId,compression_kind:"director",mode:"deterministic",attempt_index:0,status:"fallback",selected:true,source_output:cOut,final_response:fallback,error:compErr.message||String(compErr),captured_at:runtimeNow(runtime)});
            state.dirBriefs[dirId]=fallback;
            emit("director-brief",{id:dirId,brief:fallback});
          } catch(fallbackErr){
            // The Director succeeded. Do not overwrite its stage or invent a
            // selected compression event. Export verification may be incomplete.
            state.dirBriefs[dirId]=null;
            state.stageErrors.push(dirI.label+" compression unavailable: "+errorText(fallbackErr));
            emit("director-brief",{id:dirId,brief:null});
          }
        }
      } catch(dirErr) {
        var errMsg="[Director failed: "+dirErr.message+"]";
        await finishProvenance("director:"+dirId,null,"failed",dirErr,null,null,null);
        emit("director-loading",{id:dirId,loading:false});
        emit("director-output",{id:dirId,output:errMsg});
        state.stageErrors.push(dirI.label+" failed");
        results_seq.push(Object.assign({},dirI,{output:errMsg}));
        state.dirBriefs[dirId]=null;
      }
    }
    state.results=results_seq;
    emit("director-results",{results:state.results});
    emit("stages-done",{value:1});

    var briefSummary=state.results.map(function(d){
      var brief=state.dirBriefs[d.id];
      var inputKind=directorSynthesisInputKind(brief,d.output);
      if(inputKind==="FULL_SOURCE")fullSourceRequired=true;
      if(inputKind==="SOURCE_UNAVAILABLE")sourceUnavailable=true;
      return "### "+d.label+"\n"+formatBriefForSynthesis(brief,d.output);
    }).join("\n\n");

    // L-18: one tally per run, shared by every stage told the dominant signal or counts.
    var signalTally=tallyDirectorSignals(state.results);
    state.signalTally=signalTally;
    var proceed=signalTally.proceed;
    var caution=signalTally.caution;
    var halt=signalTally.halt;
    var notApplicable=signalTally.notApplicable;
    var undefinedCount=signalTally.undefinedCount;
    var dominant=signalTally.dominant;
    var signalCountNote="\n\n[AUTHORITATIVE SIGNAL COUNTS — use these exact figures in your Signal Tally, do not recount from text: "+proceed+" PROCEED / "+caution+" CAUTION / "+halt+" HALT"+(notApplicable>0?" / "+notApplicable+" NOT APPLICABLE":"")+(undefinedCount>0?" / "+undefinedCount+" UNDEFINED":"")+". Total directors: "+state.results.length+". DOMINANT SIGNAL: "+dominant+" — use exactly this single word for the Dominant Signal field, not a compound like HALT/CAUTION. NOT APPLICABLE means the Director correctly determined the proposal is outside their mandate — do not count as PROCEED.]";

    try {
      stageEmitter(emit,"surface_map",true);
      var surfaceSystem=surfaceMapperSystem(config.analysisMode,activeDir,config.instructions,dominant);
      var surfaceUser="Decision: "+config.decision+"\n\nAll Director Governance Briefs:\n"+briefSummary+signalCountNote;
      await beginProvenance("surface_map","synthesis",null,surfaceSystem+authorityBoundaryPrompt("surface_map"),surfaceUser,false);
      var surfaceResult=await runGovernedWithRaw("surface_map",surfaceSystem,surfaceUser,config.autoContinue);
      state.surfaceMapOut=surfaceResult.output;
      await finishProvenance("surface_map",state.surfaceMapOut,"success",null,
        surfaceResult.rawOutput,
        "stripCalibrationBleed_v1+authority_repair",
        "post_authority_repair"
      );
      emit("stage-output",{stage:"surface_map",output:state.surfaceMapOut});
      await storeSynthesisBrief("surfacemap","Decision Surface Map",state.surfaceMapOut);
      setSynthesisStageStatus("surface_map","success");
    } catch(e){ await finishProvenance("surface_map",null,"failed",e,null,null,null); recordStageFailure("surface_map","Surface Mapper",e); }
    stageEmitter(emit,"surface_map",false); emit("stages-done",{value:2});

    var fullDirSummary=state.results.map(function(d){return "### "+d.label+"\n"+d.output;}).join("\n\n");
    void fullDirSummary;
    var epistemicBriefSummary=state.results.map(function(r){
      var brief=state.dirBriefs[r.id];
      var confMatch=r.output.match(/Confidence:?\s*(HIGH|MEDIUM|LOW)/i);
      var confLabel=confMatch?"\nDirector self-rated confidence: "+confMatch[1]:"";
      var fragMatch=r.output.match(/A\)\s*Fragility signals identified:([^\n]+(?:\n[^\n*#]{0,200})*)/i);
      var fragLabel=fragMatch?"\nFragility: "+fragMatch[1].substring(0,300).replace(/\n/g," "):"";
      return "### "+r.label+"\n"+formatBriefForSynthesis(brief,r.output)+confLabel+fragLabel;
    }).join("\n\n");
    try {
      stageEmitter(emit,"epistemic_audit",true);
      var epistemicPrompt=epistemicAuditorSystem(config.analysisMode,activeDir,config.instructions);
      var epistemicUser="Decision: "+config.decision+"\n\nDirector Governance Briefs (with confidence ratings):\n"+epistemicBriefSummary;
      await beginProvenance("epistemic_audit","synthesis",null,epistemicPrompt+authorityBoundaryPrompt("epistemic_audit"),epistemicUser,false);
      var epistemicResult=await runGovernedWithRaw("epistemic_audit",epistemicPrompt,epistemicUser,config.autoContinue);
      state.epistemicOut=epistemicResult.output;
      // Preserve the initial raw response. If retries occur, raw_output records attempt 1
      // and output_transform records the attempt count. Retry raw responses are not
      // individually preserved; the stage record holds initial custody only.
      var epistemicRawOut=epistemicResult.rawOutput;
      var epistemicAttempts=1;
      if(state.epistemicOut&&state.epistemicOut.length<2000){
        console.warn("PHDSS: Epistemic output short ("+state.epistemicOut.length+" chars), retry 1 of 2...");
        await sleep(2000);
        epistemicResult=await runGovernedWithRaw("epistemic_audit",epistemicPrompt,epistemicUser,config.autoContinue);
        state.epistemicOut=epistemicResult.output;
        epistemicAttempts=2;
        if(state.epistemicOut&&state.epistemicOut.length<2000){
          console.warn("PHDSS: Epistemic still short ("+state.epistemicOut.length+" chars), retry 2 of 2...");
          await sleep(4000);
          epistemicResult=await runGovernedWithRaw("epistemic_audit",epistemicPrompt,epistemicUser,config.autoContinue);
          state.epistemicOut=epistemicResult.output;
          epistemicAttempts=3;
        }
      }
      state.epistemicOut=state.epistemicOut?stripCalibrationBleed(state.epistemicOut):state.epistemicOut;
      var epistemicTransform="stripCalibrationBleed_v1+authority_repair+stripCalibrationBleed_v1"+(epistemicAttempts>1?"[attempt_count="+epistemicAttempts+";raw_output=attempt_1]":"");
      await finishProvenance("epistemic_audit",state.epistemicOut,"success",null,
        epistemicRawOut,
        epistemicTransform,
        "post_authority_repair+stripCalibrationBleed_v1"
      );
      emit("stage-output",{stage:"epistemic_audit",output:state.epistemicOut});
      await storeSynthesisBrief("epistemic","Epistemic Confidence Audit",state.epistemicOut);
      setSynthesisStageStatus("epistemic_audit","success");
    } catch(e){ await finishProvenance("epistemic_audit",null,"failed",e,null,null,null); recordStageFailure("epistemic_audit","Epistemic",e); }
    stageEmitter(emit,"epistemic_audit",false); emit("stages-done",{value:3});

    try {
      stageEmitter(emit,"meta",true);
      var metaPrompt=metaSystem((config.docs&&config.docs.meta)||[],config.webSearch,config.publicWebSearch,config.sessionEvidence,config.analysisMode,activeDir,config.instructions);
      var metaUser="Decision: "+config.decision+"\n\nDecision Surface Map:\n"+state.surfaceMapOut+"\n\nDirector Governance Briefs:\n"+briefSummary+(state.epistemicOut?"\n\nEpistemic Audit:\n"+state.epistemicOut:"");
      await beginProvenance("cross_domain_tension_analysis","synthesis",null,metaPrompt+authorityBoundaryPrompt("cross_domain_tension_analysis"),metaUser,config.webSearch||config.publicWebSearch);
      var metaResult=await runGovernedWithRaw("cross_domain_tension_analysis",metaPrompt,metaUser,config.autoContinue,config.webSearch||config.publicWebSearch);
      state.metaOut=metaResult.output;
      await finishProvenance("cross_domain_tension_analysis",state.metaOut,"success",null,
        metaResult.rawOutput,
        "stripCalibrationBleed_v1+authority_repair",
        "post_authority_repair"
      );
      emit("stage-output",{stage:"meta",output:state.metaOut});
      await storeSynthesisBrief("meta","Cross-Domain Tension Analysis",state.metaOut);
      setSynthesisStageStatus("meta","success");
    } catch(e){ await finishProvenance("cross_domain_tension_analysis",null,"failed",e,null,null,null); recordStageFailure("meta","META",e); }
    stageEmitter(emit,"meta",false); emit("stages-done",{value:4});

    try {
      stageEmitter(emit,"reality_anchor",true);
      var realityPrompt=realityAnchorSystem(config.analysisMode,activeDir,config.instructions);
      var realityUser="Decision: "+config.decision+"\n\nDirector Governance Briefs:\n"+briefSummary+"\n\nDecision Surface Map:\n"+state.surfaceMapOut+"\n\nMETA Synthesis:\n"+state.metaOut;
      await beginProvenance("reality_anchor","synthesis",null,realityPrompt+authorityBoundaryPrompt("reality_anchor"),realityUser,false);
      var realityResult=await runGovernedWithRaw("reality_anchor",realityPrompt,realityUser,config.autoContinue);
      state.realityAnchorOut=realityResult.output;
      await finishProvenance("reality_anchor",state.realityAnchorOut,"success",null,
        realityResult.rawOutput,
        "stripCalibrationBleed_v1+authority_repair",
        "post_authority_repair"
      );
      emit("stage-output",{stage:"reality_anchor",output:state.realityAnchorOut});
      await storeSynthesisBrief("reality","Reality Anchor",state.realityAnchorOut);
      setSynthesisStageStatus("reality_anchor","success");
    } catch(e){ await finishProvenance("reality_anchor",null,"failed",e,null,null,null); recordStageFailure("reality_anchor","Reality Anchor",e); }
    stageEmitter(emit,"reality_anchor",false); emit("stages-done",{value:5});

    try {
      stageEmitter(emit,"probe",true);
      var dominantSignal=signalTally.dominant;
      var probePrompt=adversarialProbeSystem(dominantSignal,config.analysisMode,activeDir,config.instructions,signalTally);
      var probeUser="Decision: "+config.decision+"\n\nAll Director Governance Briefs:\n"+briefSummary+"\n\nMETA-AUTHOR Synthesis:\n"+state.metaOut+"\n\nReality Anchor:\n"+state.realityAnchorOut;
      await beginProvenance("adversarial_probe","synthesis",null,probePrompt+authorityBoundaryPrompt("adversarial_probe"),probeUser,false);
      var probeResult=await runGovernedWithRaw("adversarial_probe",probePrompt,probeUser,config.autoContinue);
      state.probeOut=probeResult.output;
      await finishProvenance("adversarial_probe",state.probeOut,"success",null,
        probeResult.rawOutput,
        "stripCalibrationBleed_v1+authority_repair",
        "post_authority_repair"
      );
      emit("stage-output",{stage:"probe",output:state.probeOut});
      await storeSynthesisBrief("probe","Adversarial Probe",state.probeOut);
      setSynthesisStageStatus("probe","success");
    } catch(e){ await finishProvenance("adversarial_probe",null,"failed",e,null,null,null); recordStageFailure("probe","Probe",e); }
    stageEmitter(emit,"probe",false); emit("stages-done",{value:6});

    state.stressDecision=shouldRunStressTest(config.analysisMode,config.decision,state.results,state.surfaceMapOut,state.epistemicOut,state.probeOut,state.realityAnchorOut);
    emit("stress-decision",{stressDecision:state.stressDecision});
    if(state.stressDecision.run){
      try {
        stageEmitter(emit,"stress",true);
        var stressPrompt=stressSystem((config.docs&&config.docs.stress)||[],config.webSearch,config.publicWebSearch,config.sessionEvidence,config.analysisMode,activeDir,config.instructions);
        var stressUser="Decision: "+config.decision+"\n\nDecision Surface Map:\n"+state.surfaceMapOut+"\n\nMETA-AUTHOR:\n"+state.metaOut+"\n\nReality Anchor:\n"+state.realityAnchorOut;
        await beginProvenance("stress_test","synthesis",null,stressPrompt+authorityBoundaryPrompt("stress_test"),stressUser,config.webSearch||config.publicWebSearch);
        var stressResult2=await runGovernedWithRaw("stress_test",stressPrompt,stressUser,config.autoContinue,config.webSearch||config.publicWebSearch);
        state.stressOut=stressResult2.output;
        await finishProvenance("stress_test",state.stressOut,"success",null,
          stressResult2.rawOutput,
          "stripCalibrationBleed_v1+authority_repair",
          "post_authority_repair"
        );
        emit("stage-output",{stage:"stress",output:state.stressOut});
        await storeSynthesisBrief("stress","Decision Stress Test",state.stressOut);
        setSynthesisStageStatus("stress","success");
      } catch(e){ await finishProvenance("stress_test",null,"failed",e,null,null,null); recordStageFailure("stress","Stress",e); }
      stageEmitter(emit,"stress",false);
    } else {
      setSynthesisStageStatus("stress","skipped",null,"stress trigger not met");
      skipProvenance("stress_test","stress trigger not met");
    }
    emit("stages-done",{value:7});

    var failedDirLabels=state.results.filter(function(r){return /^\[Director failed:/i.test((r.output||"").trim());}).map(function(r){return r.label;});
    var probeInjection=(function(){
      if(!state.probeOut) return "";
      var verdict=findSignal(state.probeOut,["BOARD REASONING SOUND","SIGNIFICANT GAPS","CONCLUSION CHALLENGED"])||"not determined";
      var strongestMatch=state.probeOut.match(/\*\*The Strongest Counter-Argument\*\*[^\n]*\n([\s\S]*?)(?=\n\*\*[A-Za-z]|$)/i);
      var strongest=strongestMatch?(strongestMatch[1]||"").trim().substring(0,600):"See Adversarial Probe output.";
      return "\n\n⚠ ADVERSARIAL PROBE VERDICT: "+verdict+"\nThe Probe's strongest argument was:\n"+strongest+"\n\nYou MUST include an **Adversarial Probe Response** section in your output — between **Coverage Limitations** and **Director Signal Distribution**. Report the Probe verdict exactly as supplied, surface its strongest challenge, and show where that challenge aligns with, conflicts with, or remains unresolved against the other supplied reasoning. Do not ACCEPT or REBUT on the Chair's own authority. Do not determine whether the Probe wins, whether the dominant signal stands, or whether the challenge changes the institutional disposition. Preserve the challenge for human judgment. This section is mandatory and parser-matched.";
    })();
    try {
      stageEmitter(emit,"chair",true);
      var chairPrompt=chairSystem((config.docs&&config.docs.chair)||[],config.webSearch,config.publicWebSearch,config.sessionEvidence,config.analysisMode,activeDir,failedDirLabels,config.instructions);
      var chairUser="Decision: "+config.decision+"\n\nDecision Surface Map:\n"+state.surfaceMapOut+"\n\nMETA-AUTHOR:\n"+state.metaOut+"\n\nReality Anchor:\n"+state.realityAnchorOut+(state.stressOut?"\n\nStress Test:\n"+state.stressOut:"")+(state.probeOut?"\n\nAdversarial Bias Probe:\n"+state.probeOut:"")+probeInjection;
      await beginProvenance("chair","synthesis",null,chairPrompt+authorityBoundaryPrompt("chair"),chairUser,config.webSearch||config.publicWebSearch);
      var chairResult=await runGovernedWithRaw("chair",chairPrompt,chairUser,config.autoContinue,config.webSearch||config.publicWebSearch);
      state.chairOut=await repairChair(chairResult.output,chairPrompt,chairUser);
      // raw_output: initial model response (attempt 1). The repairChair pass is a second
      // enforceSynthesisAuthority invocation; if it generates replacement responses via
      // the authority-repair loop, those responses are internal to the authority contract
      // layer and are not separately captured here. The transform name records this boundary.
      await finishProvenance("chair",state.chairOut,"success",null,
        chairResult.rawOutput,
        "stripCalibrationBleed_v1+authority_repair[pass=1]+authority_repair[pass=2;repair_responses=not_captured]",
        "post_authority_repair[pass=2]"
      );
      emit("stage-output",{stage:"chair",output:state.chairOut});
      await storeSynthesisBrief("chair","Chair Decision",state.chairOut);
      setSynthesisStageStatus("chair","success");
    } catch(e){ await finishProvenance("chair",null,"failed",e,null,null,null); recordStageFailure("chair","Chair",e); }
    stageEmitter(emit,"chair",false); emit("stages-done",{value:8});

    if(!state.synthesisStageStatus.chair||state.synthesisStageStatus.chair.status!=="success"){
      state.comparatorData=null;
      setSynthesisStageStatus("comparator","skipped",null,"required upstream stage chair failed");
      emit("comparator-skipped",{reason:"required upstream stage chair failed"});
      skipProvenance("comparator","required upstream stage chair failed");
    } else {
      try {
        var pCount=signalTally.proceed;
        var cCount=signalTally.caution;
        var hCount=signalTally.halt;
        var killSwitchHints=(function(){
          var hints=[];
          var measureDir=state.results.find(function(r){return r.id==="measurement";});
          var safetyDir=state.results.find(function(r){return r.id==="safety";});
          var behaviourDir=state.results.find(function(r){return r.id==="behaviour";});
          [measureDir,safetyDir,behaviourDir].forEach(function(dir){
            if(!dir||!dir.output) return;
            var m=dir.output.match(/(?:override rates?|accuracy|wait time|uptake|utilisation)[^.]*?(\d+%)[^.]*\./gi);
            if(m) m.slice(0,2).forEach(function(s){hints.push(s.trim().substring(0,150));});
          });
          if(hints.length===0) return "";
          return "\n\nKILL SWITCH REQUIREMENT: Each kill_switch entry must contain a measurable indicator + specific threshold + timeframe. Examples from Director analyses:\n"+hints.map(function(h){return "- "+h;}).join("\n")+"\nFormat each kill switch as: \"[indicator] exceeds/falls below [threshold] [timeframe].\"";
        })();
        var comparatorPrompt=comparatorJsonSystem(config.decisionId,config.decisionSignal,state.results,config.analysisMode,activeDir,state.chairOut,config.instructions,pCount,cCount,hCount);
        var comparatorUser="Run comparator now."+killSwitchHints;
        await beginProvenance("comparator","comparator",null,comparatorPrompt+authorityBoundaryPrompt("comparator"),comparatorUser,false);
        var comparatorResult=await runGovernedWithRaw("comparator",comparatorPrompt,comparatorUser,config.autoContinue);
        var compRaw=comparatorResult.output;
        var compParsed=validateComparatorSchema(extractFirstJsonObject(compRaw));
        if(compParsed&&compParsed.summary&&typeof compParsed.summary.decision_signal_interpretation==="string"){
          var interp=compParsed.summary.decision_signal_interpretation;
          if(interp.indexOf(String(cCount))===-1||interp.indexOf(String(hCount))===-1){
            compParsed.summary.decision_signal_interpretation="[Signal tally: "+pCount+" PROCEED / "+cCount+" CAUTION / "+hCount+" HALT] "+interp;
          }
        }
        await finishProvenance("comparator",compRaw,"success",null,
          comparatorResult.rawOutput,
          "stripCalibrationBleed_v1+authority_repair",
          "post_authority_repair"
        );
        state.comparatorData={raw:compRaw,parsed:compParsed,created_at:runtimeNow(runtime)};
        emit("comparator",{comparatorData:state.comparatorData});
        setSynthesisStageStatus("comparator","success");
      } catch(e){ await finishProvenance("comparator",null,"failed",e,null,null,null); recordStageFailure("comparator","Comparator",e); }
    }

    if(state.results.length>0){
      var compressionRefs=await Promise.all(state.governanceProvenance.compression_events.map(compressionEventRef));
      var record=buildLedgerRecord(makeLedgerInput(config,state,state.stressDecision),runtime);
      emit("ledger-record",{record:record});
      state.ledgerRecord=record;
      var stageRecords=Object.keys(state.governanceProvenance.stages).map(function(key){return state.governanceProvenance.stages[key];});
      var embeddedCounts={};
      activeDir.forEach(function(dir){embeddedCounts[dir.id]=((config.docs&&config.docs[dir.id])||[]).length;});
      state.governanceProvenance.manifest=await createGovernanceManifest({
        decision_id:config.decisionId,
        captured_at:runtimeNow(runtime),
        deployment_commit:config.deploymentCommit||"UNRECORDED",
        instruction_commit:INSTRUCTION_COMMIT,
        instruction_sources:config.instructionSources||{},
        analysis_mode:config.analysisMode,
        decision_text:config.decision,
        chair_selected_directors:config.chairSelectedIds||[],
        auto_continue:config.autoContinue,
        web_search:config.webSearch,
        public_web_search:config.publicWebSearch,
        session_evidence_count:(config.sessionEvidence||[]).length,
        director_embedded_evidence_counts:embeddedCounts,
        active_directors:activeDir.map(function(d){return d.id;}),
        omitted_directors:omittedDir.map(function(d){return d.id;}),
        stages:stageRecords,
        compression_events:compressionRefs,
        compression_results:await compressionResultRefs(),
        final_ledger:record
      });
      emit("governance-provenance-manifest",{manifest:state.governanceProvenance.manifest,stages:state.governanceProvenance.stages});
    }
  } catch(fatalErr) {
    state.fatalError=fatalErr;
    if(state.results.length>0){
      try {
        var compressionRefsFatal=await Promise.all(state.governanceProvenance.compression_events.map(compressionEventRef));
        var fatalRecord=buildLedgerRecord(makeLedgerInput(config,state,config.priorStressTestResult),runtime);
        emit("ledger-record",{record:fatalRecord});
        state.ledgerRecord=fatalRecord;
        var fatalStages=Object.keys(state.governanceProvenance.stages).map(function(key){return state.governanceProvenance.stages[key];});
        state.governanceProvenance.manifest=await createGovernanceManifest({
          decision_id:config.decisionId,captured_at:runtimeNow(runtime),deployment_commit:config.deploymentCommit||"UNRECORDED",
          instruction_commit:INSTRUCTION_COMMIT,instruction_sources:config.instructionSources||{},analysis_mode:config.analysisMode,decision_text:config.decision,chair_selected_directors:config.chairSelectedIds||[],auto_continue:config.autoContinue,
          web_search:config.webSearch,public_web_search:config.publicWebSearch,session_evidence_count:(config.sessionEvidence||[]).length,
          active_directors:activeDir.map(function(d){return d.id;}),omitted_directors:omittedDir.map(function(d){return d.id;}),
          stages:fatalStages,compression_events:compressionRefsFatal,compression_results:await compressionResultRefs(),final_ledger:fatalRecord
        });
        emit("governance-provenance-manifest",{manifest:state.governanceProvenance.manifest,stages:state.governanceProvenance.stages});
      } catch(e) {}
    }
  }

  return state;
}
