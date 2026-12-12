import {
  safeMatch,
  extractBulletLines,
  extractSection,
  dedupItems,
} from "../parsers.js";
import {
  SYNTHESIS_VERDICT_FIELDS,
  isValidDirectorBriefText,
  isValidSynthesisBriefText,
} from "../governance-record-contract.js";
import {
  authorityBoundaryPrompt,
  assessAuthorityBoundary,
} from "../authority-contract.js";
import { apiCall as defaultApiCall } from "./anthropic-client.js";
import { emitCompressionEvent } from "./compression-provenance.js";
import { classifyDirectorSignal } from "../signal-tally.js";

function countMatches(text,pattern) {
  return (String(text||"").match(pattern)||[]).length;
}

// R02: bounded lexical diagnostic, not proposition-level semantic verification.
// Inspect JSON string fields independently. Negation in one field does not
// exempt an assertion in a neighbouring field.
function evidenceTextFields(text){
  try {
    const values=[];
    const walk=v=>{
      if(typeof v==="string")values.push(v);
      else if(Array.isArray(v))v.forEach(walk);
      else if(v&&typeof v==="object")Object.values(v).forEach(walk);
    };
    walk(JSON.parse(text));
    return values;
  } catch { return [String(text||"")]; }
}
function clausePrefix(text,index){
  return text.slice(Math.max(0,index-180),index)
    .split(/[.;!?\n]|\b(?:but|however|whereas|although|nevertheless)\b|,\s*(?:and|or)\s+/i).at(-1);
}
// Permit a bounded article/modifier sequence in a negated complement, not
// arbitrary intervening text or a later independent proposition.
function qualifiedStrong(prefix){
  // A thousands separator within a numeral is not a clause boundary.
  prefix=prefix.replace(/(\d),(?=\d{3}(?:\D|$))/g,"$1");
  return /\b(?:not(?:\s+(?:yet|been|independently)){0,3}|never|(?:cannot|can't|could not|may not|might not|must|should|would|could|may|might|will need to|needs? to|has to|have to|is to|remains? to)\s+(?:yet\s+)?be|not\s+be|not\s+been)\s*$/i.test(prefix)
    || /\b(?:should not|must not|cannot|do not|does not)\s+(?:treat|regard|describe|characterise|characterize|present|classify)\b(?:(?!\b(?:as|and|or)\b)[^,;.!?\n]){1,120}\bas\s+(?:(?:a|an|the)\s+)?(?:(?:independently|fully|conclusively|definitively|empirically|formally|already|well)\s+){0,2}$/i.test(prefix)
    || /\b(?:should not|must not|cannot)\s+be\s+(?:treated|regarded|described|characterised|characterized|presented|classified)\s+as\s+(?:(?:a|an|the)\s+)?(?:(?:independently|fully|conclusively|definitively|empirically|formally|already|well)\s+){0,2}$/i.test(prefix)
    || /\b(?:if|unless|until|provided that)\b[^,;.!?\n]{0,120}\b(?:is|are|was|were|be|been)\s*$/i.test(prefix);
}
function hasStrongAssertion(text){
  return evidenceTextFields(text).some(field=>Array.from(field.matchAll(/\b(?:confirmed|verified|established|proven)\b/gi))
    .some(m=>!qualifiedStrong(clausePrefix(field,m.index))));
}
const weakEvidencePattern=()=>/\b(?:unknown|not supplied|unverified|unconfirmed|undocumented|not (?:been )?(?:demonstrated|documented|established|verified|confirmed)|no documentation|inferred|speculative)\b/gi;
function hasAbsenceAssertion(text){
  return evidenceTextFields(text).some(field=>Array.from(field.matchAll(/\b(?:does not exist|do not exist|non[- ]existent|absent|(?:has|have|had) not occurred|did not occur|(?:has|have|had) never occurred|never occurred)\b/gi)).some(m=>{
    const before=clausePrefix(field,m.index);
    const after=field.slice(m.index+m[0].length,m.index+m[0].length+100);
    if(/^absent$/i.test(m[0])&&/^\s+(?:from|in)\s+(?:the\s+)?(?:(?:supplied|provided|available|current)\s+)?(?:record|evidence|documentation|material)\b/i.test(after))return false;
    if(/\b(?:does not|do not|did not|cannot|can't|must not|should not)\s+(?:establish|prove|confirm|infer|imply|demonstrate|conclude|mean)\b[^,;.!?\n]{0,100}\b(?:that|whether)\s+[^,;.!?\n]{0,90}$/i.test(before))return false;
    if(/\b(?:if|unless|until|whether)\s+[^,;.!?\n]{0,100}$/i.test(before))return false;
    return true;
  }));
}
export function assessProvenanceMonotonicity(sourceText, compressedText) {
  const source=String(sourceText||"");
  const out=String(compressedText||"");
  const sourceLow=countMatches(source,weakEvidencePattern());
  const sourceDirectors=countMatches(source,/\bDirector\b/gi);
  const outputStrong=hasStrongAssertion(out);
  const sourceStrong=hasStrongAssertion(source);

  if(sourceLow>=3 && sourceDirectors>=3 && outputStrong && !sourceStrong) {
    return {violates:true,reason:"CONVERGENCE_TO_CONFIRMATION"};
  }
  if(sourceLow>0 && outputStrong && !sourceStrong) {
    return {violates:true,reason:"EPISTEMIC_STATUS_PROMOTION"};
  }
  const sourceHasWeakExistence=/\b(?:not supplied|unverified|unconfirmed|undocumented|not (?:been )?(?:demonstrated|documented|established|verified|confirmed)|no documentation|unknown)\b/i.test(source);
  if(sourceHasWeakExistence && hasAbsenceAssertion(out) && !hasAbsenceAssertion(source)) {
    return {violates:true,reason:"ABSENCE_PROMOTION"};
  }
  return {violates:false,reason:null};
}

export function compressionSystem() {
  return "You are the Governance Brief Extractor for a Public Health Decision Stewardship Board.\n\nYou receive the full output of a single Director and compress it into a structured Governance Brief JSON object. This JSON serves two consumers: the synthesis pipeline (which reads the technical fields) and a board-readable Governance Record display (which reads the governance_record fields). Populate both fully from the same source output — do not treat either as optional.\n\nRULES — TECHNICAL FIELDS:\n1. Extract, do not paraphrase, any named legal/regulatory/statutory blockers verbatim in regulatory_blockers.\n2. signal must equal the authoritative source classification supplied with this request: PROCEED / CAUTION / HALT / NOT APPLICABLE / UNDEFINED / FAILED. Never infer a directional signal from analysis or turn missing evidence into CAUTION. UNDEFINED means no usable explicit signal, not failed analysis; retain useful analytical content.\n3. confidence must match the Director's stated or implied confidence level (HIGH / MEDIUM / LOW).\n4. core_judgment must stand alone.\n5. overflow_flags must capture any finding too nuanced to compress.\n6. prerequisites are non-negotiable conditions that must be met before the decision is defensible.\n\nRULES — GOVERNANCE RECORD FIELDS:\n8. key_discovery: the single most important finding from this Director, in plain language. 1-2 sentences.\n9. primary_tension: the core trade-off or conflict this domain surfaces, framed as 'X versus Y'. One sentence.\n10. signal_rationale: why this Director landed on its signal, in plain language. 1-2 sentences.\n11. room_should_discuss: 3-5 questions the board should actually discuss.\n12. most_likely_to_benefit: 1-4 short phrases naming who benefits if this domain's concerns are heeded.\n13. most_exposed_to_failure: 1-4 short phrases naming who bears the cost if this domain's concerns are ignored.\n14. non_negotiable_conditions: source-grounded conditions in plain language.\n15. governance_implication: the single takeaway sentence for the decision as a whole.\n16. Do not invent content. Empty source fields must stay empty.\n17. EPISTEMIC PROVENANCE IS MONOTONIC: compression may preserve or lower confidence when the source warrants it, but must never increase evidentiary status. Preserve unknown, not supplied, unverified, unconfirmed, not demonstrated, inferred, and speculative status. Do not rewrite these as verified, confirmed, established, absent, non-existent, or does not exist unless the source itself supplies that stronger status. Convergence is not corroboration; repetition is not verification; absence of supplied evidence is not evidence of absence.\n\nReturn ONLY valid JSON in this exact shape:\n{\"director\":\"\",\"signal\":\"\",\"confidence\":\"\",\"core_judgment\":\"\",\"critical_risks\":[],\"assumptions\":[],\"prerequisites\":[],\"view_change_triggers\":[],\"coverage_limit\":\"\",\"regulatory_blockers\":[],\"overflow_flags\":[],\"governance_record\":{\"key_discovery\":\"\",\"primary_tension\":\"\",\"signal_rationale\":\"\",\"room_should_discuss\":[],\"most_likely_to_benefit\":[],\"most_exposed_to_failure\":[],\"non_negotiable_conditions\":[],\"governance_implication\":\"\"}}\n\nNo preamble, no commentary, no markdown fences.";
}

export function executiveDiscovery(text) {
  if (!text) return "";
  var kd=safeMatch(text,/\*\*Key Discovery:?\*\*\s*([\s\S]*?)(?=\n\s*\n|\n\*\*[A-Za-z]|$)/i,1);
  if (kd) return kd.trim();
  var exec=safeMatch(text,/##\s+EXECUTIVE LAYER\s*\n+([\s\S]*?)(?=\n---|\n##\s+|\n\*\*[A-Za-z]|$)/i,1);
  if (exec) return exec.replace(/\*\*[^*]+\*\*:?\s*/g,"").trim().split(/\n{2,}/)[0].trim();
  return (text||"").replace(/^#+[^\n]*\n+/,"").trim().split(/\n{2,}/)[0].substring(0,700).trim();
}

export function stripJsonFenceText(text) {
  return (text||"").replace(/^\x60{3}json\s*/i,"").replace(/^\x60{3}\s*/,"").replace(/\x60{3}\s*$/,"").trim();
}

export function deterministicDirectorBrief(directorLabel, fullOutput, reason) {
  const sig=classifyDirectorSignal(fullOutput);
  var confidence=safeMatch(fullOutput,/(?:Confidence|Overall Confidence)\s*:?\s*\*{0,2}(HIGH|MEDIUM|LOW)\*{0,2}/i,1)||"LOW";
  var conditions=dedupItems(extractBulletLines(fullOutput,"Non-Negotiable Conditions").concat(extractBulletLines(fullOutput,"Prerequisites")).concat(extractBulletLines(fullOutput,"Non-Negotiable Safety Conditions"))).slice(0,8);
  var risks=dedupItems(extractBulletLines(fullOutput,"Credible Harm Scenarios").concat(extractBulletLines(fullOutput,"Likely Failure Modes")).concat(extractBulletLines(fullOutput,"Unintended Consequence Risks"))).slice(0,8);
  var assumptions=dedupItems(extractBulletLines(fullOutput,"Assumptions Used (Explicit)").concat(extractBulletLines(fullOutput,"Key Assumptions"))).slice(0,8);
  var key=executiveDiscovery(fullOutput);
  var tension=extractSection(fullOutput,"Primary Tension")||"";
  var rationale=["PROCEED","CAUTION","HALT"].includes(sig)?(safeMatch(fullOutput,/\*\*Recommendation Signal\*\*:?[^A-Z]*(?:PROCEED|CAUTION|HALT)[^\n]*[—-]\s*([^\n]+)/,1)||""):"";
  return JSON.stringify({
    director:directorLabel,signal:sig,confidence:String(confidence).toUpperCase(),core_judgment:key||"See full Director analysis.",
    critical_risks:risks,assumptions:assumptions,prerequisites:conditions,view_change_triggers:extractBulletLines(fullOutput,"View Change Triggers").slice(0,6),
    coverage_limit:extractSection(fullOutput,"Coverage Limitations")||extractSection(fullOutput,"Coverage Limit")||"",
    regulatory_blockers:extractBulletLines(fullOutput,"Regulatory Blockers").slice(0,8),
    overflow_flags:["DETERMINISTIC_FALLBACK"+(reason?": "+reason:"")],
    governance_record:{key_discovery:key||"See full Director analysis.",primary_tension:tension,signal_rationale:rationale,room_should_discuss:extractBulletLines(fullOutput,"What the Room Should Discuss").slice(0,5),most_likely_to_benefit:extractBulletLines(fullOutput,"Most Likely to Benefit").slice(0,4),most_exposed_to_failure:extractBulletLines(fullOutput,"Most Exposed to Failure").slice(0,4),non_negotiable_conditions:conditions.slice(0,8),governance_implication:extractSection(fullOutput,"Governance Implication")||""}
  });
}

function apiCallFor(runtime) {
  return runtime && runtime.apiCallImpl ? runtime.apiCallImpl : defaultApiCall;
}

export async function compressDirectorOutput(directorLabel, fullOutput, runtime) {
  const parent="director:"+(runtime&&runtime.stageId?runtime.stageId.replace(/^director:/,""):String(directorLabel).toLowerCase().replace(/[^a-z0-9]+/g,"_"));
  const source=String(fullOutput||"");
  const capture=async data=>emitCompressionEvent(runtime,Object.assign({parent_stage_id:parent,compression_kind:"director",source_output:source,captured_at:new Date().toISOString()},data));
  const sourceSignal=classifyDirectorSignal(source);
  if (sourceSignal === "FAILED") {
    const failedBrief=JSON.stringify({director:directorLabel,signal:"FAILED",confidence:"LOW",core_judgment:"Director failed to complete. Full error: "+fullOutput,critical_risks:[],assumptions:[],prerequisites:[],view_change_triggers:[],coverage_limit:"Director did not complete.",regulatory_blockers:[],overflow_flags:["DIRECTOR_FAILED"],governance_record:{key_discovery:"Director did not complete.",primary_tension:"",signal_rationale:"",room_should_discuss:[],most_likely_to_benefit:[],most_exposed_to_failure:[],non_negotiable_conditions:[],governance_implication:""}});
    if(!isValidDirectorBriefText(failedBrief)) throw new Error("invalid failed Director Governance Brief schema");
    await capture({event_id:"compression:"+parent+":fallback:0",mode:"deterministic",attempt_index:0,status:"fallback",selected:true,final_response:failedBrief,error:"Director failed before compression"});
    return failedBrief;
  }
  let lastError="";
  for(let attempt=0;attempt<2;attempt++) {
    const suffix=attempt===0?"":"\n\nYour previous extraction attempt was unusable. Return the complete JSON object with every governance_record field present. Do not truncate it.";
    const system=compressionSystem();
    const user="Director: "+directorLabel+"\n\nAuthoritative source signal classification: "+sourceSignal+". Copy this value exactly; do not infer a directional signal.\n\nFull Director Output:\n"+source+suffix;
    const requestId="compression:"+parent+":attempt:"+(attempt+1);
    // The request sidecar is emitted and hashed BEFORE the model call.
    await capture({event_id:requestId+":request",phase:"request",mode:"model",attempt_index:attempt+1,status:"pending",selected:false,system_prompt:system,user_message:user});
    let raw=null,txt=null;
    try {
      raw=await apiCallFor(runtime)(system,user,false,runtime&&runtime.fetchImpl);
      txt=stripJsonFenceText(raw.text);
      if(!isValidDirectorBriefText(txt))throw new Error("invalid Director Governance Brief schema");
      if(JSON.parse(txt).signal!==sourceSignal)throw new Error("Director signal attribution mismatch: expected "+sourceSignal);
      const assessment=assessProvenanceMonotonicity(source,txt);
      if(assessment.violates)throw new Error("Director Governance Brief provenance violation: "+assessment.reason);
      await capture({event_id:requestId+":result",phase:"result",mode:"model",attempt_index:attempt+1,status:"success",selected:true,system_prompt:system,user_message:user,raw_response:raw.text,final_response:txt});
      return txt;
    } catch(e) {
      lastError=e.message||String(e);
      await capture({event_id:requestId+":result",phase:"result",mode:"model",attempt_index:attempt+1,status:"rejected",selected:false,system_prompt:system,user_message:user,raw_response:raw&&raw.text!=null?raw.text:null,final_response:txt,error:lastError});
    }
  }
  const fallback=deterministicDirectorBrief(directorLabel,source,lastError);
  if(!isValidDirectorBriefText(fallback))throw new Error("invalid deterministic Director Governance Brief schema");
  if(JSON.parse(fallback).signal!==sourceSignal)throw new Error("deterministic Director signal attribution mismatch");
  await capture({event_id:"compression:"+parent+":fallback:3",mode:"deterministic",attempt_index:3,status:"fallback",selected:true,final_response:fallback,error:lastError});
  return fallback;
}

export function synthesisLayerForModule(moduleLabel) {
  var map={
    "Decision Surface Map":"surface_map",
    "Epistemic Confidence Audit":"epistemic_audit",
    "Cross-Domain Tension Analysis":"cross_domain_tension_analysis",
    "Reality Anchor":"reality_anchor",
    "Adversarial Probe":"adversarial_probe",
    "Decision Stress Test":"stress_test",
    "Chair Decision":"chair",
    "Governance Comparator":"comparator"
  };
  return map[moduleLabel]||"chair";
}

export function synthesisBriefSystem(moduleLabel) {
  var verdictLabel=SYNTHESIS_VERDICT_FIELDS[moduleLabel]||"Verdict";
  return "You are the Governance Brief Extractor for a Public Health Decision Stewardship Board.\n\nYou receive the full output of the "+moduleLabel+" synthesis module and compress it into a structured Governance Brief JSON object for board-readable display. This is a board-readable extraction only — it does not feed the synthesis pipeline.\n\nRULES:\n1. verdict_label must be exactly '"+verdictLabel+"'.\n2. verdict must be the literal value of that field from the source output. Do not reinterpret it.\n3. key_discovery: the single most important finding, in plain language, 1-2 sentences.\n4. primary_tension: the core trade-off or conflict, framed as 'X versus Y'. Empty string if none.\n5. signal_rationale: why the module landed on its verdict, 1-2 sentences.\n6. room_should_discuss: 3-5 board questions grounded only in the source.\n7. most_likely_to_benefit: 1-4 short phrases; empty if not applicable.\n8. most_exposed_to_failure: 1-4 short phrases; empty if not applicable.\n9. non_negotiable_conditions: source-grounded conditions; empty if none.\n10. governance_implication: one source-grounded takeaway sentence.\n11. Do not invent content.\n12. EPISTEMIC PROVENANCE IS MONOTONIC: compression may preserve or lower confidence when warranted, but must not strengthen evidentiary status. Preserve unknown, not supplied, unverified, unconfirmed, not demonstrated, inferred, and speculative claims at that status. Do not convert repetition or multi-Director convergence into verification or confirmation. Do not convert missing evidence into evidence of absence.\n\nReturn ONLY valid JSON in this exact shape:\n{\"module\":\""+moduleLabel+"\",\"verdict_label\":\""+verdictLabel+"\",\"verdict\":\"\",\"key_discovery\":\"\",\"primary_tension\":\"\",\"signal_rationale\":\"\",\"room_should_discuss\":[],\"most_likely_to_benefit\":[],\"most_exposed_to_failure\":[],\"non_negotiable_conditions\":[],\"governance_implication\":\"\"}\n\nNo preamble, commentary, or markdown fences."+authorityBoundaryPrompt(synthesisLayerForModule(moduleLabel));
}

export function deterministicSynthesisBrief(moduleLabel,fullOutput,reason) {
  var verdictLabel=SYNTHESIS_VERDICT_FIELDS[moduleLabel]||"Verdict",verdict="";
  if(verdictLabel==="Dominant Signal") verdict=safeMatch(fullOutput,/\*\*Dominant Signal\*\*[^A-Z\n]*\n?\s*\[?(?:PRELIMINARY(?:[ \t]*[—-])?[ \t]+)?\[?(PROCEED|CAUTION|HALT|MIXED|UNKNOWN)\b/i,1)||"";
  else if(verdictLabel==="Epistemic Health Score") verdict=safeMatch(fullOutput,/\*\*Epistemic Health Score\*\*:?\s*(STRONG|ADEQUATE|WEAK|COMPROMISED)/i,1)||"";
  else if(verdictLabel==="Integration Signal") verdict=safeMatch(fullOutput,/\*\*Integration Signal\*\*:?\s*\*{0,2}(HIGH|MEDIUM|LOW)\*{0,2}/i,1)||"";
  else if(verdictLabel==="Operational Confidence") verdict=safeMatch(fullOutput,/\*\*Operational Confidence\*\*:?\s*\*{0,2}(HIGH|MEDIUM|LOW)\*{0,2}/i,1)||"";
  else if(verdictLabel==="Probe Verdict") verdict=safeMatch(fullOutput,/\*\*Probe Verdict\*\*:?\s*(BOARD REASONING SOUND|SIGNIFICANT GAPS|CONCLUSION CHALLENGED)/i,1)||"";
  else if(verdictLabel==="Fragility Score") verdict=safeMatch(fullOutput,/\*\*Fragility Score\*\*:?\s*([0-9]+(?:\.[0-9]+)?\s*\/\s*10)/i,1)||"";
  else if(verdictLabel==="Decision Brief Status") verdict=safeMatch(fullOutput,/\*\*Decision Brief Status\*\*:?\s*\*{0,2}([^\n]+)/i,1)||"";
  return JSON.stringify({module:moduleLabel,verdict_label:verdictLabel,verdict:String(verdict).replace(/\*\*/g,"").trim(),key_discovery:executiveDiscovery(fullOutput)||"See Technical Analysis.",primary_tension:extractSection(fullOutput,"Primary Tension")||"",signal_rationale:"",room_should_discuss:extractBulletLines(fullOutput,"What the Room Should Discuss").slice(0,5),most_likely_to_benefit:extractBulletLines(fullOutput,"Most Likely to Benefit").slice(0,4),most_exposed_to_failure:extractBulletLines(fullOutput,"Most Exposed to Failure").slice(0,4),non_negotiable_conditions:extractBulletLines(fullOutput,"Non-Negotiable Conditions").slice(0,8),governance_implication:extractSection(fullOutput,"Governance Implication")||"",_fallback_reason:reason||""});
}

export async function compressSynthesisOutput(moduleLabel,fullOutput,runtime) {
  const parent=synthesisLayerForModule(moduleLabel);
  const source=String(fullOutput||"");
  const capture=async data=>emitCompressionEvent(runtime,Object.assign({parent_stage_id:parent,compression_kind:"synthesis",source_output:source,captured_at:new Date().toISOString()},data));
  if(!source||source.length<10) {
    const fallback=deterministicSynthesisBrief(moduleLabel,source,"module did not produce output");
    if(!isValidSynthesisBriefText(fallback,moduleLabel))throw new Error("invalid empty synthesis Governance Brief schema");
    await capture({event_id:"compression:"+parent+":fallback:0",mode:"deterministic",attempt_index:0,status:"fallback",selected:true,final_response:fallback,error:"empty source output"});
    return fallback;
  }
  let lastError="";
  for(let attempt=0;attempt<2;attempt++) {
    const suffix=attempt===0?"":"\n\nYour previous extraction attempt was unusable. Return the complete JSON object exactly as requested.";
    const system=synthesisBriefSystem(moduleLabel);
    const user="Module: "+moduleLabel+"\n\nFull Module Output:\n"+source+suffix;
    const requestId="compression:"+parent+":attempt:"+(attempt+1);
    // The request sidecar is emitted and hashed BEFORE the model call.
    await capture({event_id:requestId+":request",phase:"request",mode:"model",attempt_index:attempt+1,status:"pending",selected:false,system_prompt:system,user_message:user});
    let raw=null,txt=null;
    try {
      raw=await apiCallFor(runtime)(system,user,false,runtime&&runtime.fetchImpl);
      txt=stripJsonFenceText(raw.text);
      if(!isValidSynthesisBriefText(txt,moduleLabel))throw new Error("invalid synthesis Governance Brief schema");
      const assessment=assessProvenanceMonotonicity(source,txt);
      if(assessment.violates)throw new Error("synthesis Governance Brief provenance violation: "+assessment.reason);
      const authority=assessAuthorityBoundary(parent,txt);
      if(authority.violates)throw new Error("synthesis Governance Brief authority violation: "+authority.reason);
      await capture({event_id:requestId+":result",phase:"result",mode:"model",attempt_index:attempt+1,status:"success",selected:true,system_prompt:system,user_message:user,raw_response:raw.text,final_response:txt});
      return txt;
    } catch(e) {
      lastError=e.message||String(e);
      await capture({event_id:requestId+":result",phase:"result",mode:"model",attempt_index:attempt+1,status:"rejected",selected:false,system_prompt:system,user_message:user,raw_response:raw&&raw.text!=null?raw.text:null,final_response:txt,error:lastError});
    }
  }
  const fallback=deterministicSynthesisBrief(moduleLabel,source,lastError);
  if(!isValidSynthesisBriefText(fallback,moduleLabel))throw new Error("invalid deterministic synthesis Governance Brief schema");
  await capture({event_id:"compression:"+parent+":fallback:3",mode:"deterministic",attempt_index:3,status:"fallback",selected:true,final_response:fallback,error:lastError});
  return fallback;
}

// R03: distinguish a failed Director from a failed or missing compression.
export function directorSynthesisInputKind(briefJson,fullOutput){
  const source=String(fullOutput||"");
  if(!source.trim())return "SOURCE_UNAVAILABLE";
  const signal=classifyDirectorSignal(source);
  if(signal==="FAILED")return "FAILED_DIRECTOR";
  if(!isValidDirectorBriefText(briefJson))return "FULL_SOURCE";
  const brief=JSON.parse(briefJson);
  if(brief.signal!==signal||brief.overflow_flags.some(flag=>/^DETERMINISTIC_FALLBACK\b/i.test(flag)))return "FULL_SOURCE";
  return "BRIEF";
}

export function formatBriefForSynthesis(briefJson, fallbackFullOutput) {
  const source=String(fallbackFullOutput||"");
  const kind=directorSynthesisInputKind(briefJson,source);
  if(kind==="SOURCE_UNAVAILABLE")return "DIRECTOR SOURCE UNAVAILABLE — synthesis must not substitute a brief for missing source.";
  if(kind==="FAILED_DIRECTOR")return "Signal: FAILED | Confidence: LOW\nDIRECTOR EXECUTION FAILED:\n"+source;
  if(kind==="FULL_SOURCE")return "Signal: "+classifyDirectorSignal(source)+" | Confidence: see Director source\nCOMPRESSION UNAVAILABLE OR REJECTED — FULL PROCESSED DIRECTOR SOURCE FOLLOWS (not a compressed brief):\n"+source;

  try {
    var b = JSON.parse(briefJson);
    var lines = [
      "DIRECTOR: "+b.director,
      "Signal: "+b.signal+" | Confidence: "+b.confidence,
      "Core Judgment: "+b.core_judgment,
    ];
    if (b.critical_risks&&b.critical_risks.length) lines.push("Critical Risks:\n"+b.critical_risks.map(function(r){return "  — "+r;}).join("\n"));
    if (b.assumptions&&b.assumptions.length) lines.push("Key Assumptions:\n"+b.assumptions.map(function(a){return "  — "+a;}).join("\n"));
    if (b.prerequisites&&b.prerequisites.length) lines.push("Prerequisites:\n"+b.prerequisites.map(function(p){return "  — "+p;}).join("\n"));
    if (b.regulatory_blockers&&b.regulatory_blockers.length) lines.push("⚠ Regulatory Blockers:\n"+b.regulatory_blockers.map(function(r){return "  — "+r;}).join("\n"));
    if (b.view_change_triggers&&b.view_change_triggers.length) lines.push("View Change Triggers:\n"+b.view_change_triggers.map(function(v){return "  — "+v;}).join("\n"));
    if (b.coverage_limit) lines.push("Coverage Limit: "+b.coverage_limit);
    if (b.overflow_flags&&b.overflow_flags.length) lines.push("⚑ Overflow: "+b.overflow_flags.join("; "));
    return lines.join("\n");
  } catch(e) { return "Signal: "+classifyDirectorSignal(source)+" | Confidence: see Director source\nCOMPRESSION UNAVAILABLE — FULL PROCESSED DIRECTOR SOURCE FOLLOWS:\n"+source; }
}
