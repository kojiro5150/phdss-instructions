// Strip instruction/calibration bleed from synthesis output before export.
// Matches the CALIBRATION NOTE pattern that some instruction files reproduce verbatim.
// JSX Fix 1: Strip instruction guard phrases that may bleed into Chair output.
// Targets known leak phrases from chair.md inline guards (Run 31 pattern).
// Uses targeted replacement rather than truncation to avoid losing downstream content.
// Safety net only — primary fix is chair.md moving guards into HTML comments.
// Fix P1-4: Remove verbatim-duplicated section blocks from Director outputs.
// Some instruction files emit a continuation block with the same heading twice
// (e.g. "**Likely Failure Modes**" in Behaviour, "**Goodhart / Gaming Risks**" in Measurement,
// "**Multi-Hypothesis Frame**" in Sovereignty).
// Strategy: split on heading boundaries, fingerprint each block, drop duplicates.
import { useState, useRef, useEffect } from "react";
import { scanLivedNegativeScope } from "./src/runtime/lived-negative-scope-guardrail.js";
import { extractChairItems, extractLogicalFindings, extractAbsentPerspectiveSummary, buildDashboardFindings, buildDashboardLogicalFindings, dashboardFindingCount } from "./src/runtime/dashboard-integrity.js";
import { createGovernanceExportBundle } from "./src/runtime/governance-export-bundle.js";
import {
  TRUSTED_DOMAINS,
  ANALYSIS_MODES,
  MANDATORY_DIRECTOR_IDS,
  LEDGER_SCHEMA,
} from "./src/constants.js";
import {
  DIRECTORS,
  SYNTHESIS_ROLES,
  ALL_ROLES,
  STAGE_META,
  SUGGESTED_PUSHBACKS,
} from "./src/registry.js";
import {
  resolveCoreDirectors,
  resolveChairDirectors,
  resolveActiveDirectors,
} from "./src/governance-rules.js";
import {
  safeMatch,
  extractFirstJsonObject,
  escRe,
  extractBulletLines,
  extractSection,
  findSignal,
  normItem,
  dedupItems,
} from "./src/parsers.js";
import {
  stripCalibrationBleed,
  stripInstructionArtifacts,
  deduplicateSections,
  renderMd,
} from "./src/text-utils.js";
import {
  assertBoardGovernanceRecord,
} from "./src/governance-record-contract.js";
import { loadAllInstructions, INSTRUCTION_COMMIT } from "./src/runtime/instruction-loader.js";
import {
  installApiKeyInterceptor,
  callClaude_synthesis,
  callClaudeChat,
  SYNTHESIS_MODEL,
} from "./src/runtime/anthropic-client.js";
import { buildCoverageNote } from "./src/coverage.js";
import { classifyDirectorSignal } from "./src/signal-tally.js";
import { dominantSignalFromCounts } from "./src/signal-tally.js";
import {
  chairDialogueSystem,
  directorBriefSystem,
  lensComparatorSystem,
} from "./src/prompt-builders.js";
import {
  runGovernancePipeline,
  buildLedgerRecord,
} from "./src/pipeline.js";
import {
  PHDSS_NORTH_STAR,
  ORIENTATION_AUTHORITY_CHAIN,
  ORIENTATION_FLOW,
  ORIENTATION_USE_WHEN,
  ORIENTATION_DO_NOT_USE_AS,
  ORIENTATION_MODES,
  ORIENTATION_ADVISORY_NOTE,
  ORIENTATION_LEGITIMACY_NOTE,
} from "./src/orientation.js";

// =============================================================================
// API KEY GATE
// =============================================================================

function ApiKeyGate({ onUnlock }) {
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const inputRef = useRef(null);
  useEffect(() => { setTimeout(() => inputRef.current && inputRef.current.focus(), 120); }, []);
  async function handleSubmit() {
    const trimmed = key.trim();
    if (!trimmed.startsWith("sk-ant-")) { setError("Key must start with sk-ant-"); setShake(true); setTimeout(()=>setShake(false),500); return; }
    setTesting(true); setError("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json","x-api-key":trimmed,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:10,messages:[{role:"user",content:"hi"}]}),
      });
      const data = await res.json();
      if (data.error) { setError(data.error.message||"Invalid API key."); setShake(true); setTimeout(()=>setShake(false),500); }
      else { installApiKeyInterceptor(trimmed); onUnlock(); }
    } catch(e) { setError("Could not reach Anthropic API."); setShake(true); setTimeout(()=>setShake(false),500); }
    setTesting(false);
  }
  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#060E1C 0%,#0D1A2E 50%,#071224 100%)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"system-ui,sans-serif",padding:24}}>
      <style>{`@keyframes gateIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}} @keyframes shake{0%,100%{transform:translateX(0)}18%{transform:translateX(-8px)}36%{transform:translateX(8px)}54%{transform:translateX(-5px)}72%{transform:translateX(5px)}} @keyframes spinGate{to{transform:rotate(360deg)}}`}</style>
      <div style={{position:"relative",zIndex:1,width:"100%",maxWidth:440,animation:"gateIn 0.5s cubic-bezier(0.16,1,0.3,1) both"}}>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:40}}>
          <div style={{width:48,height:48,borderRadius:14,background:"linear-gradient(135deg,#0EA5E9,#0369A1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:800,color:"#FFFFFF",boxShadow:"0 0 24px rgba(14,165,233,0.35)"}}>P</div>
          <div><div style={{fontSize:18,fontWeight:800,color:"#F0F9FF"}}>PHDSS</div><div style={{fontSize:10,color:"#38BDF8",letterSpacing:2.5,textTransform:"uppercase",fontWeight:600}}>Public Health Decision Stewardship</div></div>
        </div>
        <div style={{background:"rgba(15,23,42,0.85)",border:"1px solid rgba(56,189,248,0.2)",borderRadius:20,padding:"32px 36px",backdropFilter:"blur(20px)",animation:shake?"shake 0.45s ease":"none"}}>
          <div style={{marginBottom:28}}><div style={{fontSize:16,fontWeight:700,color:"#E2F1FF",marginBottom:8}}>Enter your Anthropic API key</div><div style={{fontSize:12,color:"#64748B",lineHeight:1.65}}>Your key is used only for direct API calls from this browser session. Never stored or transmitted elsewhere.</div></div>
          <div style={{marginBottom:20}}>
            <div style={{fontSize:11,fontWeight:600,color:"#7DD3FC",marginBottom:7}}>API KEY</div>
            <div style={{position:"relative"}}>
              <input ref={inputRef} type={show?"text":"password"} value={key} onChange={e=>{setKey(e.target.value);setError("");}} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="sk-ant-api03-..." spellCheck={false} autoComplete="off" style={{width:"100%",background:"rgba(14,165,233,0.06)",border:"1px solid "+(error?"rgba(239,68,68,0.5)":"rgba(56,189,248,0.2)"),borderRadius:10,padding:"11px 44px 11px 14px",color:"#E2F1FF",fontSize:13,fontFamily:"monospace",outline:"none",boxSizing:"border-box"}}/>
              <button onClick={()=>setShow(v=>!v)} style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"#4B5563",fontSize:13}}>{show?"🙈":"👁"}</button>
            </div>
            {error&&<div style={{marginTop:8,fontSize:11,color:"#F87171"}}>⚠ {error}</div>}
          </div>
          <button onClick={handleSubmit} disabled={testing||!key.trim()} style={{width:"100%",padding:"12px 0",borderRadius:10,border:"none",fontSize:13,fontWeight:700,cursor:testing||!key.trim()?"not-allowed":"pointer",background:testing||!key.trim()?"rgba(14,165,233,0.15)":"linear-gradient(135deg,#0EA5E9,#0369A1)",color:testing||!key.trim()?"#334155":"#FFFFFF",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {testing?(<><span style={{display:"inline-block",width:13,height:13,border:"2px solid rgba(14,165,233,0.3)",borderTopColor:"#0EA5E9",borderRadius:"50%",animation:"spinGate 0.7s linear infinite"}}/>Verifying...</>):"Unlock PHDSS →"}
          </button>
          <div style={{marginTop:22,paddingTop:18,borderTop:"1px solid rgba(56,189,248,0.1)",fontSize:10,color:"#334155",lineHeight:1.7}}>
            <span style={{color:"#38BDF8",fontWeight:600}}>Need a key?</span>{" "}<a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" style={{color:"#38BDF8",textDecoration:"underline"}}>console.anthropic.com</a>{" "}→ API Keys → Create Key.
          </div>
        </div>
        <div style={{textAlign:"center",marginTop:20,fontSize:10,color:"#1E3A4A",letterSpacing:1,fontWeight:600,textTransform:"uppercase"}}>Governance In Confidence · Australian Public Health Context · All values AUD</div>
      </div>
    </div>
  );
}




// --- RUNTIME / LEDGER CONTRACT ------------------------------------------------


// --- HELPERS ------------------------------------------------------------------
function makeDecisionId() {
  var d = new Date();
  var pad = function(n) { return String(n).padStart(2,"0"); };
  var y=d.getFullYear(), m=pad(d.getMonth()+1), day=pad(d.getDate());
  var hh=pad(d.getHours()), mm=pad(d.getMinutes()), ss=pad(d.getSeconds());
  var rand;
  try { var a=new Uint8Array(3); crypto.getRandomValues(a); rand=[].map.call(a,function(b){return b.toString(16).padStart(2,"0");}).join(""); }
  catch(e) { rand=Math.random().toString(16).slice(2,8).padEnd(6,"0"); }
  return "DR-"+y+m+day+"-"+hh+mm+ss+"-"+rand;
}


function exportAsText(filename, content) {
  // FIX 4: always use hyphenated decisionId in filename — strip non-alphanumeric except hyphens/underscores
  var safeFilename = filename.replace(/[^\w\-_.]/g, "_");
  var blob = new Blob([content], {type:"text/markdown;charset=utf-8"});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a"); a.href=url; a.download=safeFilename;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}


function downloadJson(filename, dataObj) {
  var blob = new Blob([JSON.stringify(dataObj,null,2)], {type:"application/json;charset=utf-8"});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a"); a.href=url; a.download=filename;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

async function sha256Text(text) {
  if(typeof crypto==="undefined"||!crypto.subtle||typeof TextEncoder==="undefined"){
    throw new Error("SHA-256 request provenance unavailable");
  }
  var bytes=new TextEncoder().encode(text||"");
  var digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");
}


function govHeader(decisionId, title, decision, decisionSignal, orgContext) {
  var now = new Date().toLocaleString("en-AU",{hour12:true});
  var lines = [
    "===================================================================",
    "  PHDSS - PUBLIC HEALTH DECISION STEWARDSHIP SYSTEM",
    "  "+title,
    "===================================================================",
    "  Document ID:    "+decisionId,
    "  Generated:      "+now+" AEST",
    "  Classification: GOVERNANCE IN CONFIDENCE",
    "  Currency:       Australian Dollars (AUD)",
    "-------------------------------------------------------------------",
    "  Decision:       "+(decision||"(not specified)"),
  ];
  if (decisionSignal) lines.push("  Signal:         "+decisionSignal);
  if (orgContext) lines.push("  Context:        "+orgContext);
  lines.push("===================================================================","");
  return lines.join("\n");
}


function exportDirector(dir, output, decisionId, decision, decisionSignal, orgContext, view, govRecord) {
  var isGov=view==="governance";
  var hdr=govHeader(decisionId,"DIRECTOR ANALYSIS - "+dir.label.toUpperCase()+(isGov?" - GOVERNANCE RECORD":""),decision,decisionSignal,orgContext);
  var body=isGov
    ? "DIRECTOR:  "+dir.label+"\nDOMAIN:    "+dir.desc+"\n\n"+governanceRecordToMarkdown(govRecord)
    : "DIRECTOR:  "+dir.label+"\nDOMAIN:    "+dir.desc+"\n\n"+deduplicateSections(stripCalibrationBleed(output||"(no output yet)"));
  var ftr="\n\n-------------------------------------------------------------------\nPHDSS - "+dir.label+" Director - "+decisionId+"\nAI-generated. Requires human expert review before governance use.\n";
  exportAsText("PHDSS_"+decisionId+"_"+dir.id+(isGov?"_governance_record":"")+".md",hdr+body+ftr);
}


function exportPanel(role, content, decisionId, decision, decisionSignal, orgContext, view, govRecord) {
  var isGov=view==="governance";
  var hdr=govHeader(decisionId,role.toUpperCase()+(isGov?" - GOVERNANCE RECORD":""),decision,decisionSignal,orgContext);
  var ftr="\n\n-------------------------------------------------------------------\nPHDSS - "+role+" - "+decisionId+"\nAI-generated. Currency: AUD. Requires human expert review.\n";
  if(isGov){
    exportAsText("PHDSS_"+decisionId+"_"+role.replace(/[\s/]+/g,"_")+"_governance_record.md",hdr+governanceRecordToMarkdown(govRecord)+ftr);
    return;
  }
  var cleaned=(content||"(no output)").replace(/^#\s+META-AUTHOR[^\n]*\n+/i,"");
  var debled=role.toUpperCase().indexOf("CHAIR")!==-1
    ? stripInstructionArtifacts(stripCalibrationBleed(cleaned))
    : stripCalibrationBleed(cleaned);
  exportAsText("PHDSS_"+decisionId+"_"+role.replace(/[\s/]+/g,"_")+".md",hdr+debled+ftr);
}


// RC2-E06: presence and applicable directional coverage are separate heuristics.
function governanceMeasurements(signals, metaText, chairText, epistemicScore) {
  var activeDirectorCount=signals.length;
  var covered=signals.filter(s=>s.signal!=="PENDING"&&s.signal!=="FAILED").length;
  var failedCount=signals.filter(s=>s.signal==="FAILED").length;
  var notApplicableCount=signals.filter(s=>s.signal==="NOT APPLICABLE").length;
  var proceedCount=signals.filter(s=>s.signal==="PROCEED").length;
  var cautionCount=signals.filter(s=>s.signal==="CAUTION").length;
  var haltCount=signals.filter(s=>s.signal==="HALT").length;
  var validSignalCount=proceedCount+cautionCount+haltCount;
  var applicableDirectorCount=activeDirectorCount-notApplicableCount;
  var executionCompleteness=activeDirectorCount?covered*100/activeDirectorCount:null;
  var directionalCoverage=applicableDirectorCount?validSignalCount*100/applicableDirectorCount:null;
  var aggregateSignal=dominantSignalFromCounts(proceedCount,cautionCount,haltCount);
  var stageCount=Number(covered>0)+Number(Boolean(metaText))+Number(Boolean(chairText));
  var stageCompleteness=stageCount*100/3;
  var epistemicHealthGate=epistemicScore==="WEAK"||epistemicScore==="COMPROMISED";
  var governanceLevel=aggregateSignal==="UNKNOWN"?"NOT ASSESSABLE":
    (!epistemicHealthGate&&executionCompleteness!==null&&directionalCoverage!==null&&executionCompleteness>=77&&directionalCoverage>=77&&stageCompleteness>=75)?"HIGH":stageCompleteness>=50?"MEDIUM":"LOW";
  return {covered,failedCount,notApplicableCount,proceedCount,cautionCount,haltCount,validSignalCount,applicableDirectorCount,activeDirectorCount,executionCompleteness,directionalCoverage,aggregateSignal,stageCount,stageCompleteness,governanceLevel};
}
function governanceMeasurementPresentation(d) {
  var pct=v=>v===null?"N/A":v.toFixed(2)+"%";
  return {
    execution:pct(d.executionCompleteness)+" ("+d.covered+"/"+d.activeDirectorCount+" completed)",
    directional:pct(d.directionalCoverage)+" ("+d.validSignalCount+"/"+d.applicableDirectorCount+" applicable; "+d.activeDirectorCount+" active; "+d.notApplicableCount+" NOT APPLICABLE)",
    stage:pct(d.stageCompleteness)+" ("+d.stageCount+"/3 present)",
    aggregate:d.aggregateSignal,
    level:d.governanceLevel,
    badgeText:"Governance heuristic: "+d.governanceLevel,
    qualification:"Unvalidated output-presence and signal-coverage heuristic; not verified governance assurance.",
    color:d.governanceLevel==="HIGH"?"#059669":d.governanceLevel==="MEDIUM"?"#D97706":d.governanceLevel==="NOT ASSESSABLE"?"#64748B":"#DC2626",
    background:d.governanceLevel==="HIGH"?"#D1FAE5":d.governanceLevel==="MEDIUM"?"#FEF3C7":d.governanceLevel==="NOT ASSESSABLE"?"#F1F5F9":"#FEE2E2"
  };
}

function exportFullDashboard(d, decision, decisionId, decisionSignal, orgContext, comparator, stressTestResult) {
  var hdr = govHeader(decisionId,"TRANSPARENCY DASHBOARD - FULL EXPORT",decision,decisionSignal,orgContext);
  var stressRan = stressTestResult ? stressTestResult.run : d.stress_test_ran;
  var stressReason = stressTestResult ? stressTestResult.reason : d.stress_test_reason;
  var measurement=governanceMeasurementPresentation(d);
  var rows = [
    "GOVERNANCE SCORECARD","--------------------",
    "  Analysis Mode:          "+d.analysisMode,
    "  Session Status:         "+(d.sessionGovernanceStatus||"UNKNOWN"),
    "  Failed Synthesis:       "+((d.failedSynthesisStages&&d.failedSynthesisStages.length)?d.failedSynthesisStages.join(", "):"none"),
    "  Failed Mandatory:       "+((d.failedMandatorySynthesisStages&&d.failedMandatorySynthesisStages.length)?d.failedMandatorySynthesisStages.join(", "):"none"),
    "  Stress Test:            "+(stressRan?"TRIGGERED — "+(stressReason||"triggered"):"SKIPPED — "+(stressReason||"threshold not met")),
    "  Coverage Ratio:         "+d.coverageRatio,
    "  Coverage Note:          "+d.coverageNote,
    "  Governance Level (heuristic): "+measurement.level,
    "  Execution Completeness: "+measurement.execution,
    "  Applicable Directional Signal Coverage: "+measurement.directional,
    "  Aggregate Signal: "+measurement.aggregate,
    "  Stage Completeness: "+measurement.stage,
    "  Measurement qualification: "+measurement.qualification,
    // m3 FIX: Fragility score context label — adds parenthetical indicating
    // whether score applies to the decision trajectory under analysis.
    "  Fragility Score:        "+(d.fragScore!=="-"?d.fragScore+"/10 (applies to decision trajectory under analysis)":stressRan?"Not extracted from Stress Test output":"N/A (Stress Test not run)"),
    "  Conflicts Detected:     "+d.conflictCount,
    "  Assumptions Exposed:    "+d.assumptionCount+(d.assumptions.length>0?"\n"+d.assumptions.map(function(a,i){return "    "+(i+1)+". "+a.replace(/^\d+\.\s*/,"");}).join("\n"):""),
    "  Integration Signal:     "+d.integrationSignal+(d.integrationRationale?" — "+d.integrationRationale:""),
    "  Decision Brief Status:  "+d.decisionBriefStatus+(d.decisionBriefClause?" — "+d.decisionBriefClause:""),
    "  Director Signal Distribution: "+d.haltCount+" HALT / "+d.cautionCount+" CAUTION / "+d.proceedCount+" PROCEED"+(d.probeVerdict?" — Probe verdict: "+d.probeVerdict:""),
  ];
  if (d.aiIntegrityScore!==null && d.aiIntegrityScore!==undefined) rows.push("  AI Integrity Score:     "+d.aiIntegrityScore+"% (composite: Epistemic health 60% + Adversarial Probe 40%)");
  var aiModeNote = (d.analysisMode!=="FULL")
    ? " Score is structurally depressed on partial runs ("+d.activeDirectorCount+"/"+DIRECTORS.length+" directors) — compare against FULL mode baseline, not an absolute threshold."
    : "";
  // m1 FIX: Added period after each general note phrase so the partial run
  // caveat in aiModeNote reads as a separate sentence, not a run-on.
  rows.push("  AI Integrity Note:      "+( d.aiIntegrityScore!==null ? (d.aiIntegrityScore>=70?"Adequate analytical confidence.":d.aiIntegrityScore>=40?"Moderate uncertainty — review epistemic gaps.":"High uncertainty — analytical limitations likely reflect coverage or evidence gaps.")+aiModeNote : "Not calculated" ));
  rows.push("","SYNTHESIS EXECUTION","-------------------");
  var executionLabels={surface_map:"Surface Map",epistemic_audit:"Epistemic Audit",meta:"META",reality_anchor:"Reality Anchor",probe:"Adversarial Probe",stress:"Stress Test",chair:"Chair",comparator:"Comparator"};
  var executionOrder=["surface_map","epistemic_audit","meta","reality_anchor","probe","stress","chair","comparator"];
  executionOrder.forEach(function(stage){
    var rec=d.synthesisStageStatus&&d.synthesisStageStatus[stage];
    if(!rec) return;
    rows.push("  "+(executionLabels[stage]||stage).padEnd(22)+" "+String(rec.status||"unknown").toUpperCase()+(rec.reason?" — "+rec.reason:"")+(rec.error?" — "+rec.error:""));
  });
  rows.push("","ACTIVE DIRECTORS","----------------");
  d.signals.forEach(function(s) { rows.push("  "+s.label.padEnd(34)+" "+s.signal); });
  if (d.omittedDirectors && d.omittedDirectors.length) {
    rows.push("","OMITTED DIRECTORS","------------------");
    d.omittedDirectors.forEach(function(name) { rows.push("  "+name+" (not included in this run)"); });
  }
  rows.push("","CROSS-DOMAIN CONFLICTS","----------------------");
  (d.conflicts.length ? d.conflicts : ["None detected"]).forEach(function(c,i) { rows.push("  "+(i+1)+". "+c); });
  rows.push("","HIDDEN ASSUMPTIONS","------------------");
  (d.assumptions.length ? d.assumptions : ["None detected"]).forEach(function(a,i) { rows.push("  "+(i+1)+". "+a); });
  rows.push("","DECISION CONDITIONS","-------------------");
  (d.conditions.length ? d.conditions : ["None specified"]).forEach(function(c,i) { rows.push("  "+(i+1)+". "+c); });
  rows.push("","===================================================================","  PHDSS Transparency Dashboard - "+decisionId,"  AI-generated governance analysis. Currency: AUD.","  Generated: "+d.timestamp);
  exportAsText("PHDSS_"+decisionId+"_Transparency_Dashboard.md", hdr+rows.join("\n"));
}


// --- CONSTANTS ----------------------------------------------------------------
// --- FIX 1: ADAPTIVE FIFTH DIRECTOR SELECTION --------------------------------
// AI/SaMD/algorithm procurement carve-out: when decision text contains explicit AI
// or clinical decision support keywords, Digital & AI Governance always wins as
// adaptive fifth regardless of economics keyword co-occurrence.
function makeDocEntry() {
  return { id: Math.random().toString(36).slice(2), label:"", url:"", content:"", status:"empty" };
}
function initDocs() {
  var d = {};
  ALL_ROLES.forEach(function(r){ d[r.id]=[makeDocEntry()]; });
  return d;
}


// --- API ----------------------------------------------------------------------
async function fetchGoogleDoc(url) {
  if (!url||!url.trim()) return null;
  var m = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!m) return null;
  try {
    var res = await fetch("https://docs.google.com/document/d/"+m[1]+"/export?format=txt");
    if (!res.ok) return null;
    return await res.text();
  } catch(e){ return null; }
}


// --- PROMPT BUILDERS ----------------------------------------------------------
// --- SYSTEM PROMPT BUILDERS — now read from GitHub instruction files ----------
// Each builder appends dynamic runtime context (coverage, web, docs, session evidence)
// to the base instruction file content fetched from GitHub.


// --- PARSING ------------------------------------------------------------------
// FIX 2: tightened normItem strips separator variants before comparison
function parseDashboard(decision, dirOutputs, meta, stress, chair, dialogueHistory, totalLoadedDocs, webSearch, epistemic, probe, analysisMode, activeDirectors, omittedDirectors) {
  var active = activeDirectors || DIRECTORS;
  var signals = active.map(function(d){
    var out=dirOutputs[d.id]||"";
    // PENDING is an absent UI output, not a completed UNDEFINED result.
    var sig = out ? classifyDirectorSignal(out) : "PENDING";
    var frags=extractBulletLines(out,"Fragility Signals");
    return { id:d.id, label:d.label, icon:d.icon, color:d.color, signal:sig, fragility:frags };
  });


  // E06 measurements calculated once after epistemic extraction.


  var metaText=meta||"", stressText=stress||"", chairText=chair||"", epistemicText=epistemic||"", probeText=probe||"";


  function extractMetaItems(text, heading) {
    if (!text) return [];
    var raw = [];

    // Pass 1: standard bullet-line extraction under **Heading**
    raw = raw.concat(extractBulletLines(text, heading));

    // Pass 2: extractSection prose lines — preserve SOURCED/INFERRED tags.
    // Bold-headed paragraph items (e.g. "**Clinical Safety vs Economic Viability** (sourced): ...")
    // must have their bold prefix stripped BEFORE the length/startsWith filter runs.
    extractSection(text, heading).split("\n").forEach(function(l){
      var s = l.trim();
      s = s.replace(/^\d+\.\s*\*\*(SOURCED|INFERRED)\*\*\*?\*?:?\s*/i, "$1: ");
      s = s.replace(/^\d+\.\s*\*\*([^*]+)\*\*:?\s*/, "$1: ");
      s = s.replace(/^\*\*(SOURCED|INFERRED)\*\*\*?\*?:?\s*/i, "$1: ");
      s = s.replace(/^\*\*([^*]+)\*\*:?\s*/, "$1: ");
      s = s.replace(/^[-•]\s*/, "").trim();
      // Do NOT filter on startsWith("**") here — bold prefixes have already been
      // stripped above. Filtering on remaining "**" would drop valid items.
      if (s.length > 10) raw.push(s);
    });

    // Pass 3: ## heading variant
    var h2re = new RegExp("##\\s+" + escRe(heading) + "[^\\n]*\\n([\\s\\S]*?)(?=\\n##\\s+[A-Za-z]|$)", "i");
    var h2m = text.match(h2re);
    if (h2m) {
      h2m[1].split("\n").forEach(function(l){
        var s = l.trim();
        if (!s || s.length < 10) return;
        s = s.replace(/^\d+\.\s*\*\*(SOURCED|INFERRED)\*\*\*?\*?:?\s*/i, "$1: ");
        s = s.replace(/^\d+\.\s*\*\*([^*]{10,})\*\*:?\s*/, "$1: ");
        var titleMatch = s.match(/^\*\*([^*]{10,})\*\*/);
        if (titleMatch) {
          // If the bold title is a generic label (e.g. "Sourced conflict", "Inferred conflict"),
          // use the full line text instead of just the title — otherwise dedup collapses
          // multiple "Sourced conflict" items into one.
          var title = titleMatch[1].trim();
          var GENERIC_LABELS = /^(sourced|inferred|verified|speculative)\s+(conflict|assumption|finding|hypothesis)$/i;
          if (GENERIC_LABELS.test(title) && s.length > title.length + 4) {
            // Use the full line, stripping the bold wrapper
            raw.push(s.replace(/^\*\*[^*]+\*\*\s*[-—:]?\s*/, "").trim() || s);
          } else {
            raw.push(title);
          }
        }
        else if (s.length > 15 && !s.startsWith("#")) {
          s = s.replace(/^[-•\d.]+\s*/, "").replace(/^\*+\s*/, "").trim();
          if (s.length > 10) raw.push(s);
        }
      });
    }

    // Pass 4: numbered paragraph items — META-AUTHOR often writes multi-line numbered entries.
    // e.g. "1. **SOURCED**: Safety vs Counterfactual on X. Long explanation..."
    // Grab the full section block and split on numbered-item boundaries.
    var numRe = new RegExp("\\*\\*" + escRe(heading) + "\\*\\*[^\\n]*\\n([\\s\\S]*?)(?=\\n\\*\\*[A-Za-z]|$)", "i");
    var nm = text.match(numRe);
    if (nm) {
      var block = nm[1];
      var items = block.split(/\n(?=\d+\.\s)/);
      items.forEach(function(item){
        var joined = item.replace(/\n/g, " ").trim();
        joined = joined.replace(/^\d+\.\s*/, "");
        joined = joined.replace(/\*\*(SOURCED|INFERRED)\*\*\*?\*?:?\s*/gi, "$1: ");
        joined = joined.replace(/\*\*([^*]+)\*\*/g, "$1");
        joined = joined.trim();
        if (joined.length > 20) raw.push(joined);
      });
    }

    // Filter items that are purely section-label lines — e.g. "Sourced conflicts:" or
    // "Inferred (reasonable given context):" — these are structural headings, not content.
    // Pattern: short line (under 60 chars) that ends with a colon and contains no sentence.
    var LABEL_ONLY = /^(sourced|inferred|verified|speculative)[^.!?]{0,55}:\s*$/i;
    raw = raw.filter(function(item){ return !LABEL_ONLY.test(item.trim()); });

    return dedupItems(raw).filter(function(c){ return c.length > 10; });
  }


  // Filter framing/preamble sentences from conflict extraction.
  // META-AUTHOR opens conflict sections with framing text that is not itself a conflict.
  // Filter preamble/header lines from conflict extraction.
  // Catches: framing text, section-header lines ending in colon, short lines that are
  // structural labels not analytical content (e.g. "Major analytical conflicts...:").
  var CONFLICT_FRAMING = /^(no\s+sub|sourced\s+find|potential\s+conflict\s+masked|the\s+apparent|all\s+directors|no\s+conflict|no\s+substantial|the\s+director\s+anal|the\s+board|the\s+analysis\s+reveal|major\s+analytical|shared\s+premises|hidden\s+assumptions|sourced\s*[*:$]|inferred\s*[*:$]|sourced\s+assumption|inferred\s+assumption|speculative\s+extension|sourced\s+conflict|inferred\s+conflict|this\s+rare|when\s+directors|directors\s+reach\s+unified|no\s+substantive\s+analytical)|^\*+(sourced|inferred)\s+conflict/i;
  // Also filter lines that are pure section preambles (under 120 chars, end with colon, no sentence period)
  var PREAMBLE_LINE = /^[^.!?]{10,120}:\s*$/;
  // Extended: catch framing labels used as assumption names in rare-consensus outputs
  // e.g. "Sourced assumption across multiple Directors", "Speculative extension"
  var ASSUMPTION_FRAMING = /^(sourced\s+assumption|inferred\s+assumption|speculative\s+extension|sourced\s+conflict|inferred\s+conflict|speculative\s+assumption|verified\s+assumption|this\s+analysis\s+assumes|collective\s+analysis\s+assumes)/i;
  // Deduplicate extracted items by content fingerprint (first 80 normalised chars).
  // Prevents doubled blocks where Cross-Domain output renders items twice
  // (dash separator + colon separator variants), which PREAMBLE_LINE doesn't catch.
  function dedupExtracted(items) {
    var seen = {};
    return items.filter(function(item) {
      var fp = item.trim().toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,80);
      if (seen[fp]) return false;
      seen[fp] = true;
      return true;
    });
  }
  // JSX Fix 3: Conflict filter length threshold.
  // CONFLICT_FRAMING previously discarded all items matching "sourced conflict" / "inferred conflict"
  // regardless of length — this caused substantive analytical content written under those labels
  // to be filtered out, producing "None detected" on the Dashboard even when conflicts existed.
  // Fix: only filter short items (under 80 chars) that match the framing pattern.
  // Content lines are substantively longer and should pass through regardless.
  var conflicts = dedupExtracted(
    extractLogicalFindings(metaText, "Cross-Domain Conflicts")
      .filter(function(c){
        var t = c.trim();
        if (PREAMBLE_LINE.test(t)) return false;
        if (t.length < 80 && CONFLICT_FRAMING.test(t)) return false;
        return true;
      })
  );
  var assumptions = dedupExtracted(
    extractLogicalFindings(metaText, "Hidden Assumptions")
      .filter(function(a){ return !PREAMBLE_LINE.test(a.trim()) && !ASSUMPTION_FRAMING.test(a.trim()); })
  );
  // P2.1: post-extraction validation — warn if source has more items than extracted
  (function(){
    var sourcedBlocks=(metaText.match(/\*\*(SOURCED|INFERRED)\*\*/gi)||[]).length;
    if(sourcedBlocks>2&&conflicts.length+assumptions.length<2){
      console.warn("PHDSS extraction: META has "+sourcedBlocks+" SOURCED/INFERRED blocks but only "+(conflicts.length+assumptions.length)+" conflicts+assumptions extracted — possible under-extraction");
    }
  })();
  var gaps=buildDashboardLogicalFindings(extractLogicalFindings(metaText,"Reasoning Gaps"));
  // R96-5: no silent fallback to the known-defective legacy counter.
  // F-7: count each logical tension exactly once, using the same
  // section-boundary semantics as conflicts, assumptions and reasoning gaps.
  var tensions=buildDashboardLogicalFindings(extractLogicalFindings(metaText,"Unresolved Tensions"));
  // R96-5: zero is reported as zero, not replaced by untrusted legacy extraction.
  var integrationSignal=safeMatch(metaText,/Integration Signal\*?\*?:?\s*\*{0,2}(HIGH|MEDIUM|LOW)\*{0,2}/i,1)||"-";
  // FIX 5: Extract the rationale that follows the Integration Signal label (up to end of line)
  var integrationRationale=(function(){
    var m=metaText.match(/Integration Signal\*?\*?:?\s*\*{0,2}(?:HIGH|MEDIUM|LOW)\*{0,2}[^—\n]*[—-]\s*([^\n]{10,})/i);
    if(m) return m[1].trim();
    // Fallback: grab the sentence immediately after the signal line
    var m2=metaText.match(/Integration Signal[^\n]*\n+([^\n*#]{20,})/i);
    return m2?m2[1].trim():"";
  })();
  var allFragility=[];
  signals.forEach(function(s){s.fragility.forEach(function(f){allFragility.push({text:f,source:s.label,color:s.color});});});
  var fragScore=safeMatch(stressText,/Fragility Score[^0-9]*(\d+(?:\.\d+)?)(?:\s*\/\s*10)?/,1)||null;


    var briefMatch=chairText.match(/\*\*Decision Brief Status\*\*:?\s*\*?\*?\s*(Complete(?:\s*[—–-]\s*Partial Evidence Base)?)\s*[—–-]\s*([^\n]+)/i)
    ||chairText.match(/Decision Brief Status[:\s]+\*{0,2}(Complete(?:\s*[—–-]\s*Partial Evidence Base)?)\*{0,2}\s*[—–-]\s*([^\n]+)/i);
  var decisionBriefStatus=briefMatch?briefMatch[1].trim():"-";
  var decisionBriefClause=briefMatch?briefMatch[2].replace(/\*\*/g,"").trim():"";
  var isPartialEvidenceBrief=/Partial Evidence Base/i.test(decisionBriefStatus);

  function extractConditionLines(text) {
    if (!text) return [];
    var raw = [];

    // JSX Fix 4: Numbered-bold pre-pass (highest fidelity format).
    // Runs BEFORE extractBulletLines so bulletCount cannot block this path.
    // chair.md mandates numbered-bold format for parser compliance:
    //   1. **Condition Name** — description and responsible party.
    // If this format is detected, extract and early-return — bypasses all
    // prose-splitting fallback logic which was causing "None specified" on the
    // Dashboard even when six properly-formatted conditions were present.
    var nbPreSection = extractSection(text, "Decision Conditions");
    if (nbPreSection.length > 30 && /^\s*\d+\.\s*\*\*/m.test(nbPreSection)) {
      var nbPreLines = nbPreSection.split(/(?=^\s*\d+\.\s*\*\*)/m);
      if (nbPreLines.length > 1) {
        nbPreLines.forEach(function(part) {
          var s = part.trim();
          s = s.replace(/^\d+\.\s*\*\*([^*]+)\*\*\s*[—\-–]\s*/, "$1: ").trim();
          s = s.replace(/^\d+\.\s*\*\*([^*]+)\*\*:?\s*/, "$1: ").trim();
          if (s.length > 15) raw.push(s);
        });
        if (raw.length > 0) {
          return dedupItems(raw).filter(function(s){ return s.length > 10; });
        }
      }
    }

    // --- Primary: **Decision Conditions** section ---
    raw = raw.concat(extractBulletLines(text, "Decision Conditions"));
    var section = extractSection(text, "Decision Conditions");

    // Detect prose condition blocks and split on sentence boundaries.
    // When Chair writes Decision Conditions as prose (multiple conditions in one paragraph),
    // split at ". " followed by capital letter so each condition becomes a separate item.
    var bulletCount = raw.length; // count BEFORE prose section processing

    // JSX Fix B: multi-condition prose splitting.
    // Fires when: no bullets, no numbered list.
    // Priority order: (0) parenthetical-number list, (1) paragraph breaks,
    // (1.5) em-dash, (1.6) responsible-party grouping, (2) responsibility attribution,
    // (3) sentence boundary fallback.

    // Priority 0: parenthetical-number list split.
    // Chair sometimes writes conditions as inline parenthetical list:
    // "Four conditions: (1) Condition text. (2) Condition text. (3) ..."
    // Split the section on each "(N)" occurrence, keeping conditions only.
    if (bulletCount === 0 && section.length > 30 && /\(\d+\)/.test(section)) {
      var parenRaw = section.replace(/^[^(]*([(]1[)])/, "$1"); // trim preamble before (1)
      var parenParts = parenRaw.split(/\s*\(\d+\)\s*/);
      if (parenParts.length > 2) { // >2 means at least (1) (2) found
        parenParts.forEach(function(part) {
          var s = part.trim();
          if (s.length > 20) raw.push(s);
        });
        bulletCount = raw.length;
      }
    }

    // Numbered-bold split — runs BEFORE the outer prose guard.
    // Handles: "1. **Condition Name** — description text."
    // The outer guard below blocks when numbered items are present, so this
    // must fire first to extract conditions in that format.
    if (bulletCount === 0 && section.length > 30 && /^\s*\d+\.\s*\*\*/m.test(section)) {
      var numberedBoldLines = section.split(/(?=^\s*\d+\.\s*\*\*)/m);
      if (numberedBoldLines.length > 1) {
        numberedBoldLines.forEach(function(part) {
          var s = part.trim();
          s = s.replace(/^\d+\.\s*\*\*([^*]+)\*\*\s*[—\-–]\s*/, "$1: ").trim();
          s = s.replace(/^\d+\.\s*\*\*([^*]+)\*\*:?\s*/, "$1: ").trim();
          if (s.length > 15) raw.push(s);
        });
        bulletCount = raw.length;
      }
    }

    if (bulletCount === 0 && section.length > 30
      && !/^\s*[-•]\s/m.test(section)
      && !/^\s*\d+\.\s/m.test(section)) {

      // Priority 1: paragraph-break split.
      // Chair often writes each condition as a separate paragraph (blank line between).
      // Split on double-newline before a capitalised word — each paragraph = one condition.
      var paragraphParts = section.split(/\n{2,}(?=[A-Z])/);
      if (paragraphParts.length > 1) {
        paragraphParts.forEach(function(part) {
          var s = part.trim().replace(/^However,?\s*/i, "").trim();
          if (s.length > 20) raw.push(s);
        });
        bulletCount = raw.length;
      }

      // Priority 1.5: em-dash condition split.
      // Fires when paragraph split didn't fire and conditions use "Condition — description." pattern.
      // DEFER/CONDITIONAL APPROVAL chairs often write multi-sentence prose where each condition
      // sentence contains an em-dash: "Secured recurrent funding — desc. Clinical backfill — desc."
      // Two-step: (1) split on sentence boundary ". Capital", (2) keep only sentences with em-dash.
      // Trailing non-condition sentences ("These conditions are non-negotiable...") are excluded.
      if (bulletCount === 0) {
        var emSentences = section.split(/(?<=\.)\s+(?=[A-Z])/);
        var emConditions = emSentences.filter(function(s){ return /[—–]/.test(s) && s.length > 20; });
        if (emConditions.length > 1) {
          emConditions.forEach(function(part) {
            var s = part.trim().replace(/^However,?\s*/i, "").trim();
            if (s.length > 20) raw.push(s);
          });
          bulletCount = raw.length;
        }
      }

      // Priority 1.6: responsible-party grouping.
      // Fires when P1/P1.5 didn't split but section has pattern:
      // [Condition statement.] [X is responsible for Y.] [Condition2.] [Z is responsible for W.]
      // Group each condition with its trailing "is responsible" attribution sentence.
      // Conditions without an explicit responsible sentence are kept as-is.
      if (bulletCount === 0) {
        var respSentences = section.split(/(?<=\.)\s+(?=[A-Z])/);
        if (respSentences.length > 2) {
          var grouped = [];
          var ri = 0;
          while (ri < respSentences.length) {
            var rs = respSentences[ri];
            // If next sentence is a "is responsible" attribution, merge it with current
            if (ri + 1 < respSentences.length && /\bis responsible\b|\bresponsible for\b/i.test(respSentences[ri+1])) {
              grouped.push(rs + ' ' + respSentences[ri+1]);
              ri += 2;
            } else if (/^\s*[\w][\w\s]*\bis responsible\b/i.test(rs) && grouped.length > 0) {
              // Standalone responsible sentence not merged above — merge with previous
              grouped[grouped.length-1] = grouped[grouped.length-1] + ' ' + rs;
              ri += 1;
            } else {
              grouped.push(rs);
              ri += 1;
            }
          }
          if (grouped.length > 1 && grouped.length < respSentences.length) {
            grouped.forEach(function(part) {
              var s = part.trim().replace(/^However,?\s*/i, "").trim();
              if (s.length > 20) raw.push(s);
            });
            bulletCount = raw.length;
          }
        }
      }

      // Priority 2: responsibility-attribution sentence split.
      // Fires when paragraph split didn't fire (conditions in single paragraph).
      var sentenceCount = (section.match(/\.\s+[A-Z]/g)||[]).length;
      if (bulletCount === 0 && sentenceCount >= 2) {
        // Extended named-party list covers DEFER-style conditions starting with
        // "Secured recurrent funding", "Formal Aboriginal", "Cultural supervision" etc.
        var responsibilitySplit = section.split(
          /(?<=\.\s{0,3})(?=(?:Commonwealth|WACHS|Department|KAMS|ACCHO|Workforce|Cultural|Regional|Community|Implementation|Recurrent|All staff|Training|Baseline|Site|Vendor|TGA|A confirmed|A clear|An independent|Confirmed|Established|Documented|Aboriginal|Torres|TCHHS|Each|Program|Services|Staff|Clinical|Dual|Data|Before|No|Any|Role|Supervision|NSW Health|LHD|Coordinator|Secured|Formal|Genuine|Written|Explicit|Independent|Dedicated|Protected|Verified|Funded)[^a-z])/
        );
        if (responsibilitySplit.length > 1) {
          responsibilitySplit.forEach(function(part) {
            var s = part.trim().replace(/^However,?\s*/i, "").trim();
            if (s.length > 20) raw.push(s);
          });
          bulletCount = raw.length;
        }
        // Priority 3: sentence-boundary fallback
        if (bulletCount === 0) {
          var sentenceParts = section.split(/(?<=\.\s{1,3})(?=[A-Z][a-z])/);
          if (sentenceParts.length > 1) {
            sentenceParts.forEach(function(part) {
              var s = part.trim().replace(/^However,?\s*/i, "").trim();
              if (s.length > 20) raw.push(s);
            });
            bulletCount = raw.length;
          }
        }
      }
    }

    var isProseBlock = bulletCount === 0 && section.length > 30
      && !/^\s*[-•]\s/m.test(section)
      && !/^\s*\d+\.\s/m.test(section)
      && (section.match(/[.!?]/g)||[]).length >= 1;

    // Split inline bold-heading conditions before prose-block detection.
    // Chair often writes: "**Condition A** — text. **Condition B** — text."
    // all on one line. Split into individual conditions at each **Bold** boundary.
    // Also handles numbered bold: "1. **Condition A** text. 2. **Condition B** text."
    if (bulletCount === 0 && section.length > 30) {
      // Try em-dash separated bold headings first
      var boldSplit = section.split(/(?=\*\*[A-Z][^*]+\*\*\s*[—\-–])/);
      if (boldSplit.length > 1) {
        boldSplit.forEach(function(part) {
          var s = part.trim();
          s = s.replace(/^\*\*([^*]+)\*\*\s*[—\-–]\s*/, "$1: ").trim();
          if (s.length > 15) raw.push(s);
        });
        bulletCount = raw.length;
      }
      // Also try numbered bold: "1. **text**..." or "1. **text**: ..."
      if (bulletCount === 0) {
        var numberedBoldSplit = section.split(/(?=\d+\.\s*\*\*)/);
        if (numberedBoldSplit.length > 1) {
          numberedBoldSplit.forEach(function(part) {
            var s = part.trim();
            s = s.replace(/^\d+\.\s*\*\*([^*]+)\*\*:?\s*/, "$1: ").trim();
            if (s.length > 15) raw.push(s);
          });
          bulletCount = raw.length;
        }
      }
    }

    // Only push the prose block when extractBulletLines found nothing.
    // If bullets were found, the prose block would duplicate them — the Chair
    // writes conditions as a prose block AND a Verification Phase numbered list
    // on CONDITIONAL APPROVAL outputs. Pushing both creates visible duplication.
    if (isProseBlock && bulletCount === 0) {
      var cleaned = section
        .replace(/^The recommendation requires no conditions[^.]*\.\s*/i, "")
        .replace(/^(Conditions are not applicable[^.]*\.\s*)/i, "")
        .replace(/^However,?\s*/i, "")
        .trim();
      if (cleaned.length > 15) raw.push(cleaned);
    } else if (!isProseBlock && section.length > 0) {
      var splitLines = section
        .replace(/\.\s*(\d+\.\s)/g, ".\n$1")
        .split("\n");
      splitLines.forEach(function(l){
        var s = l.trim();
        s = s.replace(/^\d+\.\s*/, "").replace(/^[-•]\s*/, "").trim();
        // JSX Fix 5: strip bold wrapper before startsWith filter so numbered-bold
        // conditions (e.g. "**Condition Name** — desc") are not discarded here.
        s = s.replace(/^\*\*([^*]+)\*\*\s*[—\-–]?\s*/, "$1: ").trim();
        if (s && s.length > 15) raw.push(s);
      });
    }

    // --- Fallback 1: Verification Phase (CONDITIONAL APPROVAL) ---
    // Handles both ## Verification Phase and **Verification Phase** heading styles.
    var vpRe = /(?:##\s+|\*\*)\s*Verification Phase[^*\n]*(?:\*\*)?\s*\n([\s\S]*?)(?=\n##\s+[A-Za-z]|\n\*\*[A-Za-z]|$)/i;
    var vpm = text.match(vpRe);
    if (vpm && raw.length === 0) {
      var nbRe = /^\s*(?:\(\d+\)|\d+[.):])\s*\*{0,2}([^*\n]{8,})/gm;
      var nbm;
      while ((nbm = nbRe.exec(vpm[1])) !== null) { raw.push(nbm[1].trim()); }
    }

    return dedupItems(raw).filter(function(s){ return s.length > 10; });
  }
  var conditions = extractChairItems(chairText,"Decision Conditions");
  if(!conditions.length) conditions = extractConditionLines(chairText);
  // F-6: never silently cap substantive Chair conditions.
  // P2.1: warn if chair text has numbered condition blocks but we extracted very few
  (function(){
    var numberedItems=(chairText.match(/^\s*\d+\.\s+\*\*/gm)||[]).length;
    if(numberedItems>2&&conditions.length<2){
      console.warn("PHDSS extraction: Chair has "+numberedItems+" numbered bold items but only "+conditions.length+" conditions extracted — possible under-extraction");
    }
  })();
  var tradeoffs=extractChairItems(chairText,"Key Trade-offs");
  if(!tradeoffs.length) tradeoffs=dedupItems(extractBulletLines(chairText,"Key Trade-offs"));
  // F-6: preserve all source trade-offs, including heading/body pairs.
  var keyDiscovery=extractSection(chairText,"Key Discovery");
  var acceptedRisk=extractSection(chairText,"Accepted Residual Risk");
  var conflictCount=conflicts.filter(function(c){return c.length>10;}).length;
  var assumptionCount=assumptions.filter(function(a){return a.length>10;}).length;

  // Extract epistemic score from the Health Score line specifically, not body text.
  // findSignal scans whole text and hits "STRONG" in body text (e.g. "STRONG evidence")
  // before reaching the actual "**Epistemic Health Score**: ADEQUATE" line.
  var epistemicScore=(function(){
    var m=epistemicText.match(/\*\*Epistemic Health Score\*\*:?\s*(STRONG|ADEQUATE|WEAK|COMPROMISED)/i);
    if(m) return m[1].toUpperCase();
    var m2=epistemicText.match(/Epistemic Health Score[:\s]+(STRONG|ADEQUATE|WEAK|COMPROMISED)/i);
    if(m2) return m2[1].toUpperCase();
    return findSignal(epistemicText,["STRONG","ADEQUATE","COMPROMISED","WEAK"]);
  })();
  var measurements=governanceMeasurements(signals,metaText,chairText,epistemicScore);
  // PA-27 / L-29: presentation must not truncate parser-returned items.
  // Render all five dashboard lists in source order; no content-based filtering here.
  var overconfidenceFlags=buildDashboardFindings(epistemicText,"Overconfidence Flags");
  var biasSignals=extractSection(epistemicText,"Systematic Bias Signals");
  var epistemicGaps=buildDashboardFindings(epistemicText,"Epistemic Gaps");
  var dirConfidence={};
  if(epistemicText){
    active.forEach(function(d){
      var re=new RegExp(d.label+"[^-]*-\\s*(HIGH|MEDIUM|LOW|UNCERTAIN)","i");
      var cm=epistemicText.match(re);
      if(cm) dirConfidence[d.id]=cm[1];
    });
  }
  var probeVerdict=findSignal(probeText,["BOARD REASONING SOUND","SIGNIFICANT GAPS","CONCLUSION CHALLENGED"]);
  var boardMissed=buildDashboardFindings(probeText,"What the Board Missed");
  var absentPerspectives=extractSection(probeText,"Whose Perspective Is Absent");
  var esNum=epistemicScore==="STRONG"?100:epistemicScore==="ADEQUATE"?65:epistemicScore==="WEAK"?30:epistemicScore==="COMPROMISED"?0:null;
  // Probe score: scale CONCLUSION CHALLENGED floor by coverage ratio.
  // On partial runs the Probe is expected to challenge — penalise less than on FULL.
  var coverageRatioNum = active.length / DIRECTORS.length;
  // Probe score: BOARD REASONING SOUND=100, SIGNIFICANT GAPS=50, CONCLUSION CHALLENGED=60.
  // CONCLUSION CHALLENGED scores higher than SIGNIFICANT GAPS because the probe found the
  // Board's dominant signal itself was wrong — a stronger analytical finding. Low scores
  // reflected a misread of the verdict as indicating system failure rather than analytical depth.
  var pvRaw=probeVerdict==="BOARD REASONING SOUND"?100:probeVerdict==="SIGNIFICANT GAPS"?50:probeVerdict==="CONCLUSION CHALLENGED"?60:null;
  var pvNum = pvRaw !== null
    ? (probeVerdict==="CONCLUSION CHALLENGED"
        ? Math.round(Math.max(pvRaw, 40 * (1 - coverageRatioNum) + pvRaw * coverageRatioNum))
        : pvRaw)
    : null;
  var aiIntegrityScore=(esNum!==null&&pvNum!==null)?Math.round(esNum*0.6+pvNum*0.4):(esNum!==null?esNum:(pvNum!==null?pvNum:null));
  var coverageNote = buildCoverageNote(analysisMode||"FULL", active, DIRECTORS);
  var coverageRatio = active.length+"/"+DIRECTORS.length;
  return {
    signals, ...measurements,
    conflicts, assumptions, gaps, tensions, integrationSignal,
    allFragility,
    fragScore: fragScore !== null ? fragScore : "-",
    fragScoreRan: fragScore !== null,
    // Three-state fragility: 'scored' | 'ran-no-score' | 'not-run'
    // resolved downstream using stressTestResult.run — see TransparencyDashboard and exportFullDashboard
    decisionBriefStatus, decisionBriefClause, isPartialEvidenceBrief, conditions, tradeoffs, keyDiscovery, acceptedRisk,
    conflictCount, assumptionCount,
    totalLoadedDocs, webSearch,
    epistemicScore, overconfidenceFlags, biasSignals, epistemicGaps, dirConfidence,
    probeVerdict, boardMissed, absentPerspectives, aiIntegrityScore,
    analysisMode: analysisMode||"FULL",
    activeDirectorCount: active.length,
    omittedDirectors: (omittedDirectors||[]).map(function(d){return d.label;}),
    coverageNote, coverageRatio,
    integrationRationale,
    timestamp: new Date().toLocaleString("en-AU"),
  };
}


// --- RENDER MD ----------------------------------------------------------------
// extractSignalSentence: splits a CAUTION/HALT/PROCEED signal verdict that appears
// inline mid-paragraph in the Executive Layer out as a standalone styled block.
// Matches the pattern "... CAUTION — this funding model can proceed only with..."
// and renders it as a separate highlighted paragraph below the executive summary.
// --- SMALL COMPONENTS ---------------------------------------------------------
function Spinner({color="#0EA5E9", size=12}) {
  return (
    <span style={{display:"inline-flex",alignItems:"center",gap:6,color:"#64748B",fontSize:11}}>
      <span style={{display:"inline-block",width:size,height:size,border:"2px solid #E2E8F0",borderTopColor:color,borderRadius:"50%",animation:"spin 0.8s linear infinite"}} />
      Thinking...
    </span>
  );
}


// --- INFOTIP ------------------------------------------------------------------
// Shared tooltip component using getBoundingClientRect for reliable fixed positioning.
// Replaces the previous inline position:fixed pattern which had no top/left coords.
function InfoTip({text}) {
  var [visible, setVisible] = useState(false);
  var [pos, setPos] = useState({top:0, left:0});
  var btnRef = useRef(null);
  function show(e) {
    e.stopPropagation();
    if (btnRef.current) {
      var r = btnRef.current.getBoundingClientRect();
      // Prefer showing below; shift left if too close to right edge
      var left = Math.min(r.left, window.innerWidth - 296);
      setPos({ top: r.bottom + 6, left: Math.max(4, left) });
    }
    setVisible(true);
  }
  function hide() { setVisible(false); }
  return (
    <span ref={btnRef}
      onMouseEnter={show} onMouseLeave={hide}
      onClick={function(e){e.stopPropagation(); visible?hide():show(e);}}
      style={{display:"inline-flex",alignItems:"center",justifyContent:"center",
        width:14,height:14,borderRadius:"50%",background:"#E2E8F0",color:"#64748B",
        fontSize:9,fontWeight:700,cursor:"help",flexShrink:0,verticalAlign:"middle",
        marginLeft:4,userSelect:"none"}}>?
      {visible&&<span style={{position:"fixed",top:pos.top,left:pos.left,
        background:"#0F172A",color:"#F8FAFC",fontSize:11,padding:"8px 12px",
        borderRadius:8,whiteSpace:"normal",width:280,lineHeight:1.6,zIndex:99999,
        fontWeight:400,boxShadow:"0 4px 16px rgba(0,0,0,0.35)",pointerEvents:"none"}}>
        {text}
      </span>}
    </span>
  );
}


function SignalPill({signal, small}) {
  var col,bg;
  if(signal==="PROCEED"){col="#059669";bg="#D1FAE5";}
  else if(signal==="CAUTION"){col="#D97706";bg="#FEF3C7";}
  else if(signal==="HALT"){col="#DC2626";bg="#FEE2E2";}
  else if(signal&&signal.indexOf("CONDITIONS")!==-1){col="#059669";bg="#D1FAE5";}
  else if(signal&&signal.indexOf("CAUTION")!==-1){col="#D97706";bg="#FEF3C7";}
  else if(signal==="DEFER"){col="#7C3AED";bg="#EDE9FE";}
  else if(signal==="DO NOT PROCEED"){col="#DC2626";bg="#FEE2E2";}
  else if(signal==="CONDITIONAL APPROVAL"){col="#0891B2";bg="#ECFEFF";}
  else if(signal==="BOARD REASONING SOUND"){col="#059669";bg="#D1FAE5";}
  else if(signal==="SIGNIFICANT GAPS"){col="#D97706";bg="#FEF3C7";}
  else if(signal==="CONCLUSION CHALLENGED"){col="#DC2626";bg="#FEE2E2";}
  else if(signal==="FAILED"){col="#DC2626";bg="#FEF2F2";}
  else{col="#64748B";bg="#F1F5F9";}
  return <span style={{fontSize:small?9:10,fontWeight:700,padding:small?"2px 7px":"3px 10px",borderRadius:20,background:bg,color:col,border:"1px solid "+col+"33",letterSpacing:0.4,whiteSpace:"nowrap"}}>{signal||"-"}</span>;
}


function ModeBadge({mode}) {
  var col=mode==="FULL"?"#059669":mode==="CORE"?"#0369A1":"#7C3AED";
  var bg=mode==="FULL"?"#D1FAE5":mode==="CORE"?"#DBEAFE":"#EDE9FE";
  return <span style={{fontSize:10,fontWeight:700,padding:"3px 10px",borderRadius:20,background:bg,color:col,border:"1px solid "+col+"33",letterSpacing:0.4,whiteSpace:"nowrap"}}>{mode}</span>;
}


function ExpandRow({label,count,items,color="#64748B",emptyMsg="None detected",bg="#F8FAFC",border="#E2E8F0",textColor="#334155",showCollapsedItemCount=false,collapsedFindingCount=null}) {
  var [open,setOpen]=useState(false);
  var hasItems=items&&items.length>0;
  return (
    <div style={{borderBottom:"1px solid #F1F5F9"}}>
      <div onClick={function(){if(hasItems)setOpen(!open);}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 0",cursor:hasItems?"pointer":"default"}}>
        <span style={{fontSize:12,color:"#475569"}}>{label}</span>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:12,fontWeight:700,color:color}}>{count}</span>
          {hasItems&&showCollapsedItemCount&&!open&&<span style={{fontSize:10,color:"#64748B"}}>{(collapsedFindingCount===null?dashboardFindingCount(items):collapsedFindingCount)+" findings — expand to view all"}</span>}
          {hasItems&&<span style={{fontSize:10,color:"#94A3B8"}}>{open?"▾":"▸"}</span>}
        </div>
      </div>
      {open&&hasItems&&
        <div style={{paddingBottom:10,display:"flex",flexDirection:"column",gap:5}}>
          {items.map(function(item,i){
            return item&&item.groupLabel
              ? <div key={i} style={{fontSize:10,fontWeight:700,padding:"8px 4px 3px",color:"#475569",borderBottom:"1px solid "+border}}>{item.text+" (group label — not a counted finding)"}</div>
              : <div key={i} style={{fontSize:11,padding:"6px 10px",borderRadius:7,background:bg,border:"1px solid "+border,color:textColor,lineHeight:1.55}}>{item&&item.ambiguousHeading?"[Possible heading — retained as a finding] "+item.text:(item.text||item)}</div>;
          })}
        </div>
      }
    </div>
  );
}


function SectionHead({title,color="#0F172A",pending}) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10,paddingBottom:8,borderBottom:"2px solid "+color+"22"}}>
      <span style={{fontSize:13,fontWeight:700,color:color}}>{title}</span>
      {pending&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:8,background:"#FEF3C7",color:"#92400E",fontWeight:600}}>Awaiting data</span>}
    </div>
  );
}


function PartialFailureButton({onSave}) {
  var [tip,setTip]=useState(false);
  return (
    <div style={{position:"relative",display:"inline-block"}}>
      <button onClick={onSave} onMouseEnter={function(){setTip(true);}} onMouseLeave={function(){setTip(false);}}
        style={{padding:"9px 16px",borderRadius:8,border:"1px solid #FDE68A",background:"#FFFBEB",color:"#92400E",fontSize:12,fontWeight:600,cursor:"pointer"}}>
        ⚠ Save partial session
      </button>
      {tip&&<div style={{position:"fixed",background:"#0F172A",color:"#F8FAFC",fontSize:11,padding:"8px 12px",borderRadius:8,width:280,lineHeight:1.6,zIndex:9999,boxShadow:"0 4px 16px rgba(0,0,0,0.35)",fontWeight:400,pointerEvents:"none",whiteSpace:"normal"}}>
        Saves whichever directors finished to the Ledger. Does not resume the run.
      </div>}
    </div>
  );
}


function PendingNote({stage,running,notStarted}) {
  if(notStarted) return (
    <div style={{display:"flex",alignItems:"center",gap:10,padding:"13px 16px",borderRadius:10,background:"#F8FAFC",border:"1px solid #E2E8F0"}}>
      <div style={{width:8,height:8,borderRadius:"50%",background:"#CBD5E0",flexShrink:0}}/>
      <div><div style={{fontSize:11,fontWeight:700,color:"#64748B",marginBottom:2}}>No session data yet</div><div style={{fontSize:11,color:"#94A3B8"}}>Run a Board session first.</div></div>
    </div>
  );
  return (
    <div style={{display:"flex",alignItems:"center",gap:10,padding:"13px 16px",borderRadius:10,background:"#FFFBEB",border:"1px solid #FDE68A"}}>
      <div style={{width:8,height:8,borderRadius:"50%",background:"#F97316",flexShrink:0,animation:"pulse 1.2s infinite"}}/>
      <div><div style={{fontSize:11,fontWeight:700,color:"#92400E",marginBottom:2}}>{running?"Waiting for "+stage+"...":stage+" not yet run"}</div></div>
    </div>
  );
}


// --- TRANSPARENCY DASHBOARD ---------------------------------------------------
function TransparencyDashboard({decision,dirOutputs,meta,stress,chair,epistemic,probe,dialogueHistory,totalLoadedDocs,webSearch,decisionId,decisionSignal,orgContext,comparator,running,done,surfaceMap,realityAnchor,analysisMode,activeDirectors,omittedDirectors,stressTestResult,sessionGovernanceStatus,stageStatuses,failedSynthesisStages,failedMandatorySynthesisStages}) {
  var d=parseDashboard(decision,dirOutputs,meta,stress,chair,dialogueHistory,totalLoadedDocs,webSearch,epistemic,probe,analysisMode,activeDirectors,omittedDirectors);
  d.sessionGovernanceStatus=sessionGovernanceStatus||null;
  d.synthesisStageStatus=stageStatuses||{};
  d.failedSynthesisStages=failedSynthesisStages||[];
  d.failedMandatorySynthesisStages=failedMandatorySynthesisStages||[];
  var measurement=governanceMeasurementPresentation(d);
  var govColor=measurement.color;
  var govBg=measurement.background;
  var fragNum=parseInt(d.fragScore)||0;
  var fragColor=fragNum>=7?"#DC2626":fragNum>=4?"#D97706":"#059669";
  var isPartial=d.analysisMode!=="FULL";
  var stages=[
    {label:"Directors",done:Object.keys(dirOutputs).length>=(activeDirectors||DIRECTORS).length},
    {label:"Surface Map",done:!!surfaceMap},{label:"META",done:!!meta},{label:"Reality",done:!!realityAnchor},
    {label:"Probe",done:!!probe},{label:"Stress",done:!!stress},{label:"Epistemic",done:!!epistemic},{label:"Chair",done:!!chair},
  ];
  var stagesComplete=stages.filter(function(s){return s.done;}).length;
  var highConf=[],lowConf=[];
  if(d.dirConfidence){
    (activeDirectors||DIRECTORS).forEach(function(dir){
      var conf=d.dirConfidence[dir.id];
      if(conf==="HIGH") highConf.push(dir.label);
      else if(conf==="LOW"||conf==="UNCERTAIN") lowConf.push(dir.label);
    });
  }
  var biasSummary=d.biasSignals?d.biasSignals.split(/[.!?]/)[0].trim():"";
  var absentSummary=extractAbsentPerspectiveSummary(probe);
  var briefReady=d.decisionBriefStatus&&d.decisionBriefStatus!=="-";
  var briefColor=d.isPartialEvidenceBrief?"#B45309":briefReady?"#0369A1":"#64748B";
  var briefBg=d.isPartialEvidenceBrief?"#FFFBEB":briefReady?"#EFF6FF":"#F8FAFC";
  var briefBorder=d.isPartialEvidenceBrief?"#FDE68A":briefReady?"#BFDBFE":"#E2E8F0";

  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      {running&&
        <div style={{marginBottom:16,padding:"14px 20px",borderRadius:14,background:"#FFFBEB",border:"1px solid #FDE68A"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10,marginBottom:10}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:10,height:10,borderRadius:"50%",background:"#F97316",animation:"pulse 1.2s infinite"}}/>
              <span style={{fontSize:12,fontWeight:700,color:"#92400E"}}>Board session in progress — dashboard updating live</span>
            </div>
            <span style={{fontSize:11,color:"#B45309"}}>{stagesComplete}/8 stages complete</span>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {stages.map(function(s){
              return <div key={s.label} style={{display:"flex",alignItems:"center",gap:6,padding:"4px 12px",borderRadius:20,background:s.done?"#F0FDF4":"#FFF7ED",border:"1px solid "+(s.done?"#BBF7D0":"#FED7AA")}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:s.done?"#22C55E":"#F97316",animation:s.done?"none":"pulse 1.2s infinite"}}/>
                <span style={{fontSize:11,fontWeight:600,color:s.done?"#15803D":"#C2410C"}}>{s.label}</span>
              </div>;
            })}
          </div>
        </div>
      }
      {d.sessionGovernanceStatus&&d.sessionGovernanceStatus!=="COMPLETE"&&
        <div style={{marginBottom:16,padding:"12px 16px",borderRadius:12,background:d.failedMandatorySynthesisStages.length>0?"#FEF2F2":"#FFFBEB",border:"1px solid "+(d.failedMandatorySynthesisStages.length>0?"#FECACA":"#FDE68A")}}>
          <div style={{fontSize:11,fontWeight:800,color:d.failedMandatorySynthesisStages.length>0?"#B91C1C":"#92400E",letterSpacing:0.4,marginBottom:4}}>
            {d.failedMandatorySynthesisStages.length>0?"INCOMPLETE GOVERNANCE RUN":"DEGRADED GOVERNANCE RUN"}
          </div>
          <div style={{fontSize:11,color:d.failedMandatorySynthesisStages.length>0?"#B91C1C":"#92400E",lineHeight:1.55}}>
            Session status: {d.sessionGovernanceStatus}. Failed synthesis stages: {d.failedSynthesisStages.length?d.failedSynthesisStages.join(", "):"none"}.
          </div>
        </div>}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18,flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontSize:14,fontWeight:700,color:"#0F172A",marginBottom:3}}>Transparency Dashboard</div>
          <div style={{fontSize:11,color:"#64748B"}}>{decisionId} — {d.timestamp}</div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <ModeBadge mode={d.analysisMode}/>
          <span style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:"#F1F5F9",color:"#475569",fontWeight:600,border:"1px solid #E2E8F0"}}>{d.coverageRatio} directors</span>
          <span style={{fontSize:11,padding:"4px 12px",borderRadius:20,background:govBg,color:govColor,fontWeight:700,border:"1px solid "+govColor+"33"}}>{measurement.badgeText}</span>
          {(done||Object.keys(dirOutputs||{}).length>0)&&<button onClick={function(){exportFullDashboard(d,decision,decisionId,decisionSignal,orgContext,comparator,stressTestResult);}} style={{padding:"7px 16px",borderRadius:8,border:"none",background:"linear-gradient(135deg,#0EA5E9,#0369A1)",color:"#FFFFFF",fontSize:11,fontWeight:700,cursor:"pointer"}}>Export .md</button>}
        </div>
      </div>
      {isPartial&&
        <div style={{marginBottom:14,padding:"12px 16px",borderRadius:10,background:"#FFFBEB",border:"1px solid #FDE68A",display:"flex",gap:10,alignItems:"flex-start"}}>
          <span style={{fontSize:16,flexShrink:0}}>⚠</span>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:"#92400E",marginBottom:3}}>Partial Coverage — {d.analysisMode} Mode</div>
            <div style={{fontSize:11,color:"#78350F",lineHeight:1.6}}>{d.coverageNote}</div>
            {d.omittedDirectors&&d.omittedDirectors.length>0&&
              <div style={{marginTop:6,display:"flex",flexWrap:"wrap",gap:5}}>
                {d.omittedDirectors.map(function(name,i){return <span key={i} style={{fontSize:10,padding:"2px 8px",borderRadius:10,background:"rgba(220,38,38,0.08)",color:"#B91C1C",border:"1px solid rgba(220,38,38,0.2)"}}>{name}</span>;})}
              </div>
            }
          </div>
        </div>
      }

      {/* ── 1. VERDICT STRIP ─────────────────────────────────────────────── */}
      <div style={{background:"#FFFFFF",border:"2px solid "+briefBorder,borderRadius:14,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 8px rgba(0,0,0,0.06)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
          {/* Chair verdict */}
          <div style={{display:"flex",alignItems:"center",gap:14,flex:"1 1 auto",minWidth:0}}>
            <div style={{padding:"10px 18px",borderRadius:10,background:briefBg,border:"1px solid "+briefBorder,whiteSpace:"nowrap"}}>
              <div style={{fontSize:10,color:"#64748B",fontWeight:600,letterSpacing:0.6,marginBottom:3,textTransform:"uppercase"}}>Decision Brief Status</div>
              <div style={{fontSize:18,fontWeight:800,color:briefColor,letterSpacing:-0.3,lineHeight:1.3}}>{briefReady?<span>{d.decisionBriefStatus}{d.decisionBriefClause&&<span style={{fontSize:12,fontWeight:500,color:"#475569",marginLeft:6}}>— {d.decisionBriefClause}</span>}</span>:<span style={{color:"#94A3B8",fontWeight:400,fontSize:14}}>Awaiting Decision Brief…</span>}</div>
            </div>
            {/* Signal balance */}
            <div style={{padding:"10px 16px",borderRadius:10,background:"#F8FAFC",border:"1px solid #E2E8F0",whiteSpace:"nowrap"}}>
              <div style={{fontSize:10,color:"#64748B",fontWeight:600,letterSpacing:0.6,marginBottom:3,textTransform:"uppercase"}}>Director Signals</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                {d.proceedCount>0&&<span style={{fontSize:14,fontWeight:800,color:"#059669"}}>{d.proceedCount}<span style={{fontSize:10,fontWeight:600,marginLeft:2}}>P</span></span>}
                {d.cautionCount>0&&<span style={{fontSize:14,fontWeight:800,color:"#D97706"}}>{d.cautionCount}<span style={{fontSize:10,fontWeight:600,marginLeft:2}}>C</span></span>}
                {d.haltCount>0&&<span style={{fontSize:14,fontWeight:800,color:"#DC2626"}}>{d.haltCount}<span style={{fontSize:10,fontWeight:600,marginLeft:2}}>HALT</span></span>}
                {(d.proceedCount+d.cautionCount+d.haltCount)===0&&<span style={{fontSize:13,color:"#94A3B8",fontStyle:"italic"}}>—</span>}
              </div>
            </div>
          </div>
          {/* Right cluster: fragility + probe + epistemic */}
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"stretch"}}>
            <div style={{padding:"10px 14px",borderRadius:10,background:d.fragScore!=="-"?(fragNum>=7?"#FEF2F2":fragNum>=4?"#FFFBEB":"#F0FDF4"):"#F8FAFC",border:"1px solid "+(d.fragScore!=="-"?(fragNum>=7?"#FECACA":fragNum>=4?"#FDE68A":"#BBF7D0"):"#E2E8F0"),textAlign:"center",minWidth:72}}>
              <div style={{fontSize:10,color:"#64748B",fontWeight:600,letterSpacing:0.5,marginBottom:3,textTransform:"uppercase"}}>Fragility</div>
              <div style={{fontSize:18,fontWeight:800,color:d.fragScore!=="-"?fragColor:"#94A3B8"}}>{d.fragScore!=="-"?d.fragScore+"/10":"—"}</div>
            </div>
            <div style={{padding:"10px 14px",borderRadius:10,background:d.probeVerdict==="BOARD REASONING SOUND"?"#F0FDF4":d.probeVerdict==="SIGNIFICANT GAPS"?"#FFFBEB":d.probeVerdict==="CONCLUSION CHALLENGED"?"#FEF2F2":"#F8FAFC",border:"1px solid "+(d.probeVerdict==="BOARD REASONING SOUND"?"#BBF7D0":d.probeVerdict==="SIGNIFICANT GAPS"?"#FDE68A":d.probeVerdict==="CONCLUSION CHALLENGED"?"#FECACA":"#E2E8F0"),textAlign:"center",minWidth:90}}>
              <div style={{fontSize:10,color:"#64748B",fontWeight:600,letterSpacing:0.5,marginBottom:3,textTransform:"uppercase"}}>Probe</div>
              <div style={{fontSize:11,fontWeight:800,color:d.probeVerdict==="BOARD REASONING SOUND"?"#059669":d.probeVerdict==="SIGNIFICANT GAPS"?"#D97706":d.probeVerdict==="CONCLUSION CHALLENGED"?"#DC2626":"#94A3B8",lineHeight:1.2}}>
                {d.probeVerdict||"—"}
              </div>
            </div>
            <div style={{padding:"10px 14px",borderRadius:10,background:d.epistemicScore==="STRONG"?"#F0FDF4":d.epistemicScore==="ADEQUATE"?"#FFFBEB":(d.epistemicScore==="WEAK"||d.epistemicScore==="COMPROMISED")?"#FEF2F2":"#F8FAFC",border:"1px solid "+(d.epistemicScore==="STRONG"?"#BBF7D0":d.epistemicScore==="ADEQUATE"?"#FDE68A":(d.epistemicScore==="WEAK"||d.epistemicScore==="COMPROMISED")?"#FECACA":"#E2E8F0"),textAlign:"center",minWidth:90}}>
              <div style={{fontSize:10,color:"#64748B",fontWeight:600,letterSpacing:0.5,marginBottom:3,textTransform:"uppercase"}}>Epistemic</div>
              <div style={{fontSize:14,fontWeight:800,color:d.epistemicScore==="STRONG"?"#059669":d.epistemicScore==="ADEQUATE"?"#D97706":(d.epistemicScore==="WEAK"||d.epistemicScore==="COMPROMISED")?"#DC2626":"#94A3B8"}}>{d.epistemicScore||"—"}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. DECISION BRIEF ───────────────────────────────────────────── */}
      <div style={{background:"#FFFFFF",border:"1px solid #E2E8F0",borderRadius:14,padding:"18px 20px",marginBottom:14,boxShadow:"0 1px 4px rgba(0,0,0,0.04)"}}>
        <SectionHead title="Decision Brief" color="#0F172A" pending={!chair&&!done}/>
        {!chair?<PendingNote stage="Chair Decision Brief" running={running} notStarted={!running&&!done}/>:
          <div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
              <div style={{padding:"12px 14px",borderRadius:10,background:briefBg,border:"1px solid "+briefBorder}}>
                <div style={{fontSize:10,color:"#64748B",marginBottom:4,textTransform:"uppercase",fontWeight:700}}>Brief status</div>
                <div style={{fontSize:14,fontWeight:800,color:briefColor,lineHeight:1.35}}>{d.decisionBriefStatus||"—"}</div>
              </div>
              <div style={{padding:"12px 14px",borderRadius:10,background:"#F8FAFC",border:"1px solid #E2E8F0"}}>
                <div style={{fontSize:10,color:"#64748B",marginBottom:4,textTransform:"uppercase",fontWeight:700}}>Director distribution</div>
                <div style={{fontSize:14,fontWeight:800,color:"#334155"}}>{d.haltCount+" HALT / "+d.cautionCount+" CAUTION / "+d.proceedCount+" PROCEED"}</div>
              </div>
              <div style={{padding:"12px 14px",borderRadius:10,background:"#FAFAFA",border:"1px solid #E2E8F0"}}>
                <div style={{fontSize:10,color:"#64748B",marginBottom:4,textTransform:"uppercase",fontWeight:700}}>Fragility exposure</div>
                <div style={{fontSize:20,fontWeight:700,color:d.fragScore!=="-"?fragColor:"#94A3B8"}}>{d.fragScore!=="-"?d.fragScore+"/10":(stressTestResult&&stressTestResult.run?"—":"N/A")}</div>
              </div>
            </div>
            {d.decisionBriefClause&&<div style={{marginBottom:12,padding:"9px 12px",borderRadius:9,background:"#EFF6FF",border:"1px solid #BFDBFE",fontSize:11,color:"#1E3A5F",lineHeight:1.6}}>
              <span style={{fontWeight:700}}>Central unresolved tension — </span>{d.decisionBriefClause}
            </div>}
            {d.conditions.length>0&&<div><div style={{fontSize:10,fontWeight:700,color:"#0369A1",marginBottom:6,textTransform:"uppercase",letterSpacing:0.6}}>Decision Conditions</div><div style={{display:"flex",flexDirection:"column",gap:5}}>{d.conditions.map(function(c,i){return <div key={i} style={{fontSize:11,padding:"6px 10px",borderRadius:8,background:"#F8FAFC",border:"1px solid #E2E8F0",color:"#334155",lineHeight:1.55}}><span style={{fontWeight:700,color:"#0369A1",marginRight:6}}>{i+1}.</span>{c.replace(/^\d+\.\s*/,"")}</div>;})}</div></div>}
            {d.tradeoffs.length>0&&<div style={{marginTop:12}}><div style={{fontSize:10,fontWeight:700,color:"#7C3AED",marginBottom:6,textTransform:"uppercase",letterSpacing:0.6}}>Key Trade-offs</div><div style={{display:"flex",flexDirection:"column",gap:5}}>{d.tradeoffs.map(function(t,i){return <div key={i} style={{fontSize:11,padding:"6px 10px",borderRadius:8,background:"#F5F3FF",border:"1px solid #DDD6FE",color:"#5B21B6",lineHeight:1.55}}><span style={{fontWeight:700,marginRight:6}}>{i+1}.</span>{t.replace(/^\d+\.\s*/,"")}</div>;})}</div></div>}
          </div>
        }
      </div>

      {/* ── 3. GOVERNANCE SCORECARD ──────────────────────────────────────── */}
      <div style={{background:"#FFFFFF",border:"1px solid #E2E8F0",borderRadius:14,padding:"18px 20px",marginBottom:14,boxShadow:"0 1px 4px rgba(0,0,0,0.04)"}}>
        <SectionHead title="Governance Scorecard" color="#0F172A"/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:0}}>
          <ExpandRow label="Execution completeness" count={measurement.execution} color="#475569" items={d.signals.map(s=>s.label+": "+s.signal)} bg="#F8FAFC" border="#E2E8F0" textColor="#334155"/>
          <ExpandRow label="Applicable directional signal coverage" count={measurement.directional} color="#475569" items={d.signals.map(s=>s.label+": "+s.signal)} bg="#F8FAFC" border="#E2E8F0" textColor="#334155"/>
          <ExpandRow label="Stage Completeness" count={measurement.stage} color="#475569" items={["Completed Director output, META and Chair only; Stress Test excluded.",measurement.qualification]} bg="#F8FAFC" border="#E2E8F0" textColor="#334155"/>
          <ExpandRow label="Aggregate signal" count={measurement.aggregate} color="#475569" items={[measurement.qualification]} bg="#F8FAFC" border="#E2E8F0" textColor="#334155"/>
          <ExpandRow label="Signal balance" count={d.proceedCount+"P / "+d.cautionCount+"C / "+d.haltCount+" HALT"+(d.failedCount?" / "+d.failedCount+" ERR":"")} color={d.haltCount>3?"#DC2626":d.haltCount>0?"#D97706":"#059669"} items={d.signals.filter(function(s){return s.signal!=="PENDING"&&s.signal!=="FAILED";}).map(function(s){return s.label+": "+s.signal;})} bg="#F8FAFC" border="#E2E8F0" textColor="#334155"/>
          <ExpandRow label="Integration coherence" count={d.integrationSignal||"-"} color={d.integrationSignal==="HIGH"?"#059669":d.integrationSignal==="MEDIUM"?"#D97706":d.integrationSignal==="LOW"?"#DC2626":"#94A3B8"} items={(d.integrationRationale?["Rationale: "+d.integrationRationale]:[]).concat(d.tensions)} bg="#FFF7ED" border="#FED7AA" textColor="#92400E"/>
          <ExpandRow label="Epistemic health" count={d.epistemicScore||"-"} color={d.epistemicScore==="STRONG"?"#059669":d.epistemicScore==="ADEQUATE"?"#D97706":(d.epistemicScore==="WEAK"||d.epistemicScore==="COMPROMISED")?"#DC2626":"#94A3B8"} items={d.overconfidenceFlags} showCollapsedItemCount bg="#FFF5F5" border="#FECACA" textColor="#7F1D1D"/>
          <ExpandRow label="Adversarial gap finding" count={d.probeVerdict||"-"} color={d.probeVerdict==="BOARD REASONING SOUND"?"#059669":d.probeVerdict==="SIGNIFICANT GAPS"?"#D97706":d.probeVerdict==="CONCLUSION CHALLENGED"?"#DC2626":"#94A3B8"} items={d.boardMissed} showCollapsedItemCount bg="#F5F3FF" border="#DDD6FE" textColor="#5B21B6"/>
          <ExpandRow label="Decision brief status" count={d.decisionBriefStatus||"-"} color={d.isPartialEvidenceBrief?"#B45309":briefReady?"#0369A1":"#94A3B8"} items={(d.decisionBriefClause?[d.decisionBriefClause]:[]).concat(d.conditions)} bg="#EFF6FF" border="#BFDBFE" textColor="#1E3A5F"/>
          <ExpandRow label="Fragility score" count={d.fragScore!=="-"?d.fragScore+"/10":(stressTestResult&&stressTestResult.run?"Not extracted":"N/A — not run")} color={d.fragScore!=="-"?fragColor:"#94A3B8"} items={d.allFragility.map(function(f){return "["+f.source+"] "+f.text;})} bg="#FFF5F5" border="#FECACA" textColor="#7F1D1D"/>
          <ExpandRow label="AI Integrity score ⓘ" collapsedFindingCount={dashboardFindingCount(d.epistemicGaps)} count={d.aiIntegrityScore!==null&&d.aiIntegrityScore!==undefined?d.aiIntegrityScore+"%":"-"} color={d.aiIntegrityScore>=70?"#059669":d.aiIntegrityScore>=40?"#D97706":"#DC2626"} showCollapsedItemCount items={d.epistemicGaps.concat(d.aiIntegrityScore!==null?["Composite: Epistemic health (60%) + Adversarial Probe (40%). Low scores indicate analytical uncertainty, not a system error."+(d.analysisMode!=="FULL"?" Expected range for "+d.analysisMode+" mode ("+d.activeDirectorCount+"/"+DIRECTORS.length+" directors) is lower than FULL mode — score is structurally depressed by partial coverage.":"")]:[])} bg="#FFF5F5" border="#FECACA" textColor="#7F1D1D"/>
        </div>
      </div>

      {/* ── 4. CROSS-DOMAIN TENSION ANALYSIS ─────────────────────────────── */}
      <div style={{background:"#FFFFFF",border:"1px solid #E2E8F0",borderRadius:14,padding:"18px 20px",marginBottom:14,boxShadow:"0 1px 4px rgba(0,0,0,0.04)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,paddingBottom:12,borderBottom:"2px solid #7C3AED22"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:28,height:28,borderRadius:8,background:"#7C3AED18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}><span style={{color:"#7C3AED"}}>M</span></div>
            <span style={{fontSize:13,fontWeight:700,color:"#0F172A"}}>Cross-Domain Tension Analysis</span>
            <span style={{fontSize:10,padding:"2px 8px",borderRadius:8,background:"#EDE9FE",color:"#7C3AED",fontWeight:600,letterSpacing:0.3}}>Cross-domain synthesis</span>
          </div>
          {!meta&&<PendingNote stage="Cross-Domain Tension Analysis" running={running} notStarted={!running&&!meta}/>}
          {meta&&<span style={{fontSize:11,color:"#64748B"}}>{d.assumptionCount} assumption{d.assumptionCount!==1?"s":""} · {d.conflictCount} conflict{d.conflictCount!==1?"s":""} · {d.gaps.length} gap{d.gaps.length!==1?"s":""}</span>}
        </div>
        {meta ? (
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
            <div style={{background:"#F5F3FF",borderRadius:10,padding:"12px 14px",border:"1px solid #DDD6FE"}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10}}>
                <div style={{width:22,height:22,borderRadius:6,background:"#EDE9FE",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11}}>⚠️</div>
                <div><div style={{fontSize:10,fontWeight:700,color:"#5B21B6",textTransform:"uppercase",letterSpacing:0.8}}>Hidden Assumptions</div><div style={{fontSize:10,color:"#7C3AED",marginTop:1}}>{d.assumptionCount>0?d.assumptionCount+" surfaced":"None detected"}</div></div>
              </div>
              {d.assumptions.length>0?<div style={{display:"flex",flexDirection:"column",gap:5}}>{d.assumptions.map(function(a,i){return <div key={i} style={{padding:"6px 9px",borderRadius:7,background:"#FFFFFF",border:"1px solid #DDD6FE"}}><div style={{display:"flex",alignItems:"flex-start",gap:6}}><span style={{fontSize:9,fontWeight:700,color:"#7C3AED",flexShrink:0,marginTop:2}}>{i+1}</span><span style={{fontSize:11,color:"#334155",lineHeight:1.55}}>{a.replace(/^\d+\.\s*/,"")}</span></div></div>;})}</div>:<div style={{fontSize:11,color:"#94A3B8",fontStyle:"italic",padding:"6px 0"}}>No assumptions extracted.</div>}
            </div>
            <div style={{background:"#FFF7ED",borderRadius:10,padding:"12px 14px",border:"1px solid #FED7AA"}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10}}>
                <div style={{width:22,height:22,borderRadius:6,background:"#FEF3C7",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11}}>⚡</div>
                <div><div style={{fontSize:10,fontWeight:700,color:"#92400E",textTransform:"uppercase",letterSpacing:0.8}}>Cross-Domain Conflicts</div><div style={{fontSize:10,color:"#D97706",marginTop:1}}>{d.conflictCount>0?d.conflictCount+" detected":"None detected"}</div></div>
              </div>
              {d.conflicts.length>0?<div style={{display:"flex",flexDirection:"column",gap:5}}>{d.conflicts.map(function(c,i){return <div key={i} style={{padding:"6px 9px",borderRadius:7,background:"#FFFFFF",border:"1px solid #FED7AA"}}><div style={{display:"flex",alignItems:"flex-start",gap:6}}><span style={{fontSize:9,fontWeight:700,color:"#D97706",flexShrink:0,marginTop:2}}>{i+1}</span><span style={{fontSize:11,color:"#334155",lineHeight:1.55}}>{c.replace(/^\d+\.\s*/,"")}</span></div></div>;})}</div>:<div style={{fontSize:11,color:"#94A3B8",fontStyle:"italic",padding:"6px 0"}}>No conflicts extracted.</div>}
            </div>
            <div style={{background:"#F0FDF4",borderRadius:10,padding:"12px 14px",border:"1px solid #BBF7D0"}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10}}>
                <div style={{width:22,height:22,borderRadius:6,background:"#D1FAE5",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11}}>🧩</div>
                <div><div style={{fontSize:10,fontWeight:700,color:"#065F46",textTransform:"uppercase",letterSpacing:0.8}}>Reasoning Gaps</div><div style={{fontSize:10,color:"#059669",marginTop:1}}>{d.gaps.length>0?d.gaps.length+" found":"None identified"}</div></div>
              </div>
              {d.gaps.length>0&&<div style={{display:"flex",flexDirection:"column",gap:5,marginBottom:d.tensions.length>0?10:0}}>{d.gaps.map(function(g,i){return <div key={i} style={{padding:"6px 9px",borderRadius:7,background:"#FFFFFF",border:"1px solid #BBF7D0"}}><div style={{display:"flex",alignItems:"flex-start",gap:6}}><span style={{fontSize:9,fontWeight:700,color:"#059669",flexShrink:0,marginTop:2}}>{i+1}</span><span style={{fontSize:11,color:"#334155",lineHeight:1.55}}>{g.replace(/^\d+\.\s*/,"")}</span></div></div>;})}</div>}
              {d.tensions.length>0&&<div><div style={{fontSize:9,fontWeight:700,color:"#059669",textTransform:"uppercase",letterSpacing:0.6,marginBottom:6,marginTop:d.gaps.length>0?4:0}}>Unresolved Tensions ({d.tensions.length})</div>{d.tensions.map(function(t,i){return <div key={i} style={{fontSize:11,color:"#334155",padding:"5px 8px",borderRadius:6,background:"#FFFFFF",border:"1px solid #BBF7D0",marginBottom:4,lineHeight:1.5}}>{t.replace(/^\d+\.\s*/,"")}</div>;})}</div>}
              {d.gaps.length===0&&d.tensions.length===0&&<div style={{fontSize:11,color:"#94A3B8",fontStyle:"italic",padding:"6px 0"}}>No gaps or tensions extracted.</div>}
            </div>
          </div>
        ) : <div style={{fontSize:11,color:"#94A3B8",fontStyle:"italic",padding:"16px 0",textAlign:"center"}}>Cross-Domain Tension Analysis has not run yet.</div>}
      </div>

      {/* ── 5. CONFIDENCE-CALIBRATED ENSEMBLE ────────────────────────────── */}
      <div style={{background:"#FFFFFF",border:"1px solid #E2E8F0",borderRadius:14,padding:"18px 20px",marginBottom:14,boxShadow:"0 1px 4px rgba(0,0,0,0.04)"}}>
        {stressTestResult&&<div style={{marginBottom:12,padding:"9px 14px",borderRadius:9,background:stressTestResult.run?"#FFFBEB":"#F8FAFC",border:"1px solid "+(stressTestResult.run?"#FDE68A":"#E2E8F0"),display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:8,background:stressTestResult.run?"#FEF3C7":"#F1F5F9",color:stressTestResult.run?"#92400E":"#64748B"}}>STRESS TEST {stressTestResult.run?"TRIGGERED":"SKIPPED"}</span>
          <span style={{fontSize:11,color:stressTestResult.run?"#92400E":"#64748B"}}>{stressTestResult.reason}</span>
        </div>}
        <SectionHead title="Confidence-Calibrated Ensemble" color="#0F172A" pending={!epistemic}/>
        {!epistemic?<PendingNote stage="Epistemic Audit" running={running} notStarted={!running&&!done}/>
        :<div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14}}>
          <div><div style={{fontSize:10,fontWeight:700,color:"#059669",textTransform:"uppercase",letterSpacing:0.6,marginBottom:8}}>Best-Grounded</div>{highConf.length>0?highConf.map(function(name,i){return <div key={i} style={{fontSize:11,padding:"5px 9px",borderRadius:7,background:"#F0FDF4",border:"1px solid #BBF7D0",color:"#065F46",marginBottom:4}}>{name}</div>;}): <span style={{fontSize:11,color:"#94A3B8",fontStyle:"italic"}}>None rated HIGH</span>}</div>
          <div><div style={{fontSize:10,fontWeight:700,color:"#DC2626",textTransform:"uppercase",letterSpacing:0.6,marginBottom:8}}>Most Speculative</div>{lowConf.length>0?lowConf.map(function(name,i){return <div key={i} style={{fontSize:11,padding:"5px 9px",borderRadius:7,background:"#FEF2F2",border:"1px solid #FECACA",color:"#991B1B",marginBottom:4}}>{name}</div>;}): <span style={{fontSize:11,color:"#94A3B8",fontStyle:"italic"}}>None rated LOW</span>}</div>
          <div><div style={{fontSize:10,fontWeight:700,color:"#7C3AED",textTransform:"uppercase",letterSpacing:0.6,marginBottom:8}}>Bias Signal</div>{biasSummary?<div style={{fontSize:11,padding:"7px 10px",borderRadius:8,background:"#F5F3FF",border:"1px solid #DDD6FE",color:"#5B21B6",lineHeight:1.55}}>{biasSummary}</div>:<span style={{fontSize:11,color:"#94A3B8",fontStyle:"italic"}}>No bias signal</span>}{absentSummary&&<div style={{marginTop:8}}><div style={{fontSize:10,fontWeight:700,color:"#D97706",marginBottom:4}}>Absent Perspective</div><div style={{fontSize:11,padding:"6px 9px",borderRadius:7,background:"#FFFBEB",border:"1px solid #FDE68A",color:"#92400E",lineHeight:1.5}}>{absentSummary}</div></div>}</div>
        </div>}
      </div>

      {/* ── 6. DIRECTOR SIGNALS ──────────────────────────────────────────── */}
      <div style={{background:"#FFFFFF",border:"1px solid #E2E8F0",borderRadius:14,padding:"18px 20px",marginBottom:14,boxShadow:"0 1px 4px rgba(0,0,0,0.04)"}}>
        <SectionHead title={"Director Signals ("+d.covered+"/"+d.activeDirectorCount+" completed)"} color="#0369A1"/>
        {!d.signals.some(s=>s.signal!=="PENDING")?<PendingNote stage="Directors" running={running} notStarted={!running&&!done}/>:
          <div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:d.omittedDirectors&&d.omittedDirectors.length?10:0}}>
              {d.signals.map(function(s){
                return (
                  <div key={s.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 12px",borderRadius:9,background:"#F8FAFC",border:"1px solid "+s.color+"22"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div style={{width:22,height:22,borderRadius:6,background:s.color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11}}><span style={{color:s.color}}>{s.icon}</span></div>
                      <span style={{fontSize:11,fontWeight:600,color:"#0F172A"}}>{s.label}</span>
                    </div>
                    <SignalPill signal={s.signal} small={true}/>
                  </div>
                );
              })}
            </div>
            {d.omittedDirectors&&d.omittedDirectors.length>0&&
              <div style={{paddingTop:8,borderTop:"1px solid #F1F5F9"}}>
                <div style={{fontSize:10,fontWeight:700,color:"#94A3B8",textTransform:"uppercase",letterSpacing:0.6,marginBottom:6}}>Not Invoked in This Run</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                  {d.omittedDirectors.map(function(name,i){return <span key={i} style={{fontSize:10,padding:"3px 9px",borderRadius:10,background:"#F1F5F9",color:"#94A3B8",border:"1px solid #E2E8F0"}}>{name}</span>;})}
                </div>
              </div>
            }
          </div>
        }
      </div>

      {/* ── 7. COMPARATOR ────────────────────────────────────────────────── */}
      {comparator&&comparator.parsed&&
        <div style={{background:"#FFFFFF",border:"1px solid #BBF7D0",borderRadius:14,padding:"18px 20px",marginBottom:14}}>
          <SectionHead title="Comparator Synthesis" color="#059669"/>
          {comparator.parsed.summary&&comparator.parsed.summary.one_paragraph&&<div style={{fontSize:12,color:"#334155",lineHeight:1.7,padding:"10px 12px",borderRadius:8,background:"#F0FDF4",border:"1px solid #BBF7D0",marginBottom:12}}>{comparator.parsed.summary.one_paragraph}</div>}
          {comparator.parsed.coverage_limitations&&<div style={{fontSize:11,color:"#92400E",padding:"7px 10px",borderRadius:8,background:"#FFFBEB",border:"1px solid #FDE68A",marginBottom:10}}><span style={{fontWeight:700}}>Coverage note: </span>{comparator.parsed.coverage_limitations}</div>}
        </div>
      }
    </div>
  );
}


// --- TOGGLE -------------------------------------------------------------------
function Toggle({value,onChange,label,sublabel,color="#0EA5E9"}) {
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:"#FFFFFF",borderRadius:9,border:"1px solid #E2E8F0"}}>
      <div><div style={{fontSize:12,fontWeight:600,color:"#334155"}}>{label}</div>{sublabel&&<div style={{fontSize:11,color:"#64748B",marginTop:2}}>{sublabel}</div>}</div>
      <div onClick={function(){onChange(!value);}} style={{width:40,height:22,borderRadius:11,cursor:"pointer",background:value?color:"#0F172A",border:"1px solid "+(value?color+"88":"#334155"),position:"relative",transition:"all 0.2s",flexShrink:0}}>
        <div style={{position:"absolute",top:3,left:value?20:3,width:14,height:14,borderRadius:"50%",background:value?"#FFFFFF":"#94A3B8",transition:"left 0.2s"}}/>
      </div>
    </div>
  );
}


// --- DOC MANAGER --------------------------------------------------------------
function DocManager({roleId,color,entries,onUpdate,onFetchAll,fetchingIds}) {
  function addEntry(){ onUpdate(roleId,entries.concat([makeDocEntry()])); }
  function removeEntry(id){ var n=entries.filter(function(e){return e.id!==id;}); onUpdate(roleId,n.length?n:[makeDocEntry()]); }
  function updateEntry(id,f,v){ onUpdate(roleId,entries.map(function(e){return e.id===id?Object.assign({},e,{[f]:v}):e;})); }
  var loadedCount=entries.filter(function(e){return e.content;}).length;
  var totalWithUrl=entries.filter(function(e){return e.url&&e.url.trim();}).length;
  return (
    <div style={{marginTop:10}}>
      {entries.map(function(entry,idx){
        var isFetching=fetchingIds&&fetchingIds.has(entry.id);
        var statusEl=isFetching?<Spinner color={color}/>:entry.content?<span style={{color:"#34D399",fontSize:10}}>Loaded</span>:(entry.url&&entry.url.trim()?<span style={{color:"#FBBF24",fontSize:10}}>Pending</span>:<span style={{color:"#334155",fontSize:10}}>Empty</span>);
        return (
          <div key={entry.id} style={{display:"flex",gap:8,alignItems:"center",marginBottom:7}}>
            <div style={{fontSize:11,color:"#94A3B8",width:20,textAlign:"center",flexShrink:0}}>{idx+1}</div>
            <input value={entry.label} onChange={function(e){updateEntry(entry.id,"label",e.target.value);}} placeholder="Label..." style={{width:140,flexShrink:0,background:"#F8FAFC",border:"1px solid #E2E8F0",borderRadius:7,padding:"5px 9px",color:"#64748B",fontSize:11,outline:"none"}}/>
            <input value={entry.url} onChange={function(e){updateEntry(entry.id,"url",e.target.value);}} placeholder="Google Doc URL..." style={{flex:1,background:"#F8FAFC",border:"1px solid "+(entry.content?color+"44":"#E2E8F0"),borderRadius:7,padding:"5px 9px",color:"#334155",fontSize:11,outline:"none"}}/>
            <div style={{width:64,textAlign:"right",flexShrink:0}}>{statusEl}</div>
            <button onClick={function(){removeEntry(entry.id);}} style={{background:"transparent",border:"none",color:"#94A3B8",fontSize:14,cursor:"pointer",padding:"0 2px"}}>×</button>
          </div>
        );
      })}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:8}}>
        <button onClick={addEntry} style={{fontSize:11,padding:"4px 10px",borderRadius:7,background:"transparent",border:"1px dashed "+color+"44",color:color,cursor:"pointer"}}>+ Add document</button>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          {loadedCount>0&&<span style={{fontSize:10,color:"#34D399"}}>{loadedCount}/{entries.length} loaded</span>}
          {totalWithUrl>0&&<button onClick={function(){onFetchAll(roleId);}} style={{fontSize:11,padding:"4px 12px",borderRadius:7,background:color+"22",border:"1px solid "+color+"44",color:color,cursor:"pointer"}}>Fetch {totalWithUrl} doc{totalWithUrl>1?"s":""}</button>}
        </div>
      </div>
    </div>
  );
}


function RoleConfigBlock({role,entries,onUpdate,onFetchAll,fetchingIds}) {
  var [open,setOpen]=useState(false);
  var loaded=entries.filter(function(e){return e.content;}).length;
  return (
    <div style={{background:"#FFFFFF",border:"1px solid "+(open?role.color+"33":"#E2E8F0"),borderRadius:10,marginBottom:8}}>
      <div onClick={function(){setOpen(!open);}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",cursor:"pointer"}}>
        <div style={{display:"flex",alignItems:"center",gap:9}}>
          <span style={{fontSize:14,color:role.color}}>{role.icon}</span>
          <span style={{fontSize:12,fontWeight:600,color:"#0F172A"}}>{role.label}</span>
          {role.desc&&<span style={{fontSize:11,color:"#94A3B8"}}>— {role.desc}</span>}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {loaded>0&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:10,background:role.color+"18",color:role.color}}>{loaded} loaded</span>}
          <span style={{color:"#94A3B8",fontSize:11}}>{open?"▾":"▸"}</span>
        </div>
      </div>
      {open&&<div style={{padding:"0 14px 14px"}}><DocManager roleId={role.id} color={role.color} entries={entries} onUpdate={onUpdate} onFetchAll={onFetchAll} fetchingIds={fetchingIds}/></div>}
    </div>
  );
}


// --- DIRECTOR CARD ------------------------------------------------------------
// ── Governance Record Toggle Button ──────────────────────────────────────────
function GovToggle({view, setView, hasContent}) {
  if (!hasContent) return null;
  return (
    <div style={{display:"flex",gap:4,marginBottom:10,padding:"2px",background:"#F1F5F9",borderRadius:8,width:"fit-content"}}>
      {["governance","technical"].map(function(v){
        var active=view===v;
        return <button key={v} onClick={function(e){e.stopPropagation();setView(v);}}
          style={{fontSize:10,fontWeight:700,padding:"4px 12px",borderRadius:6,border:"none",
            background:active?"#FFFFFF":"transparent",
            color:active?"#0F172A":"#64748B",
            boxShadow:active?"0 1px 3px rgba(0,0,0,0.1)":"none",
            cursor:"pointer",textTransform:"uppercase",letterSpacing:0.5,transition:"all 0.15s"}}>
          {v==="technical"?"Technical Analysis":"Governance Record"}
        </button>;
      })}
    </div>
  );
}

// ── Generic Governance Record renderer ────────────────────────────────────────
var GOVERNANCE_SIGNAL_COLORS={
  PROCEED:{fg:"#1A6B3A",bg:"#EAF7EE",border:"#1A6B3A"},
  CAUTION:{fg:"#B7770D",bg:"#FEF9EE",border:"#B7770D"},
  HALT:{fg:"#922B21",bg:"#FDEDEC",border:"#922B21"},
  FAILED:{fg:"#922B21",bg:"#FDEDEC",border:"#922B21"}
};
var GOVERNANCE_NEUTRAL_COLOR={fg:"#1E3A4C",bg:"#EAF2FA",border:"#1A5276"};

function governanceVerdictColor(label,value){
  var v=(value||"").toUpperCase();
  if(label==="Recommendation Signal") return GOVERNANCE_SIGNAL_COLORS[v]||GOVERNANCE_NEUTRAL_COLOR;
  if(label==="Integration Signal") return v.indexOf("LOW")!==-1?GOVERNANCE_SIGNAL_COLORS.HALT:(v.indexOf("MEDIUM")!==-1||v.indexOf("HIGH")!==-1?GOVERNANCE_SIGNAL_COLORS.CAUTION:GOVERNANCE_NEUTRAL_COLOR);
  if(label==="Fragility Score"){var n=parseInt((value||"").match(/\d+/),10);return isNaN(n)?GOVERNANCE_NEUTRAL_COLOR:n>=7?GOVERNANCE_SIGNAL_COLORS.HALT:n>=4?GOVERNANCE_SIGNAL_COLORS.CAUTION:GOVERNANCE_SIGNAL_COLORS.PROCEED;}
  if(label==="Epistemic Health Score") return (v.indexOf("COMPROMISED")!==-1||v.indexOf("WEAK")!==-1)?GOVERNANCE_SIGNAL_COLORS.HALT:v.indexOf("ADEQUATE")!==-1?GOVERNANCE_SIGNAL_COLORS.CAUTION:v.indexOf("STRONG")!==-1?GOVERNANCE_SIGNAL_COLORS.PROCEED:GOVERNANCE_NEUTRAL_COLOR;
  if(label==="Probe Verdict") return v.indexOf("CONCLUSION CHALLENGED")!==-1?GOVERNANCE_SIGNAL_COLORS.HALT:v.indexOf("SIGNIFICANT GAPS")!==-1?GOVERNANCE_SIGNAL_COLORS.CAUTION:v.indexOf("SOUND")!==-1?GOVERNANCE_SIGNAL_COLORS.PROCEED:GOVERNANCE_NEUTRAL_COLOR;
  if(label==="Operational Confidence") return v.indexOf("LOW")!==-1?GOVERNANCE_SIGNAL_COLORS.HALT:v.indexOf("MEDIUM")!==-1?GOVERNANCE_SIGNAL_COLORS.CAUTION:v.indexOf("HIGH")!==-1?GOVERNANCE_SIGNAL_COLORS.PROCEED:GOVERNANCE_NEUTRAL_COLOR;
  if(label==="Dominant Signal"){
    var leading=v.match(/^\s*\[?(?:PRELIMINARY(?:[ \t]*[—-])?[ \t]+)?\[?(PROCEED|CAUTION|HALT|MIXED|UNKNOWN)\b/);
    return leading&&GOVERNANCE_SIGNAL_COLORS[leading[1]]||GOVERNANCE_NEUTRAL_COLOR;
  }
  if(label==="Decision Brief Status") return v.indexOf("PARTIAL EVIDENCE BASE")!==-1?{fg:"#B45309",bg:"#FFFBEB",border:"#B45309"}:v.indexOf("COMPLETE")!==-1?{fg:"#0369A1",bg:"#EFF6FF",border:"#0369A1"}:GOVERNANCE_NEUTRAL_COLOR;
  return GOVERNANCE_NEUTRAL_COLOR;
}

function directorBriefToGovernanceRecord(briefJson){
  var b={};try{b=JSON.parse(briefJson||"{}");}catch(e){}
  var g=b.governance_record||{},signal=(b.signal||"").toUpperCase();
  return assertBoardGovernanceRecord({
    headlineLabel:"Recommendation Signal",headline:signal||"—",headlineColor:governanceVerdictColor("Recommendation Signal",signal),
    headlineRationale:g.signal_rationale||"",keyDiscoveryLabel:"Key Discovery",keyDiscovery:g.key_discovery||b.core_judgment||"",
    primaryTension:g.primary_tension||"",roomShouldDiscuss:g.room_should_discuss||[],mostLikelyToBenefit:g.most_likely_to_benefit||[],
    mostExposedToFailure:g.most_exposed_to_failure||[],nonNegotiableConditions:g.non_negotiable_conditions||[],governanceImplication:g.governance_implication||"",
    extractionFlags:b.overflow_flags||[]
  });
}

function synthesisBriefToGovernanceRecord(briefJson){
  var b={};try{b=JSON.parse(briefJson||"{}");}catch(e){}
  return assertBoardGovernanceRecord({
    headlineLabel:b.verdict_label||"Verdict",headline:b.verdict||"—",headlineColor:governanceVerdictColor(b.verdict_label,b.verdict),
    headlineRationale:b.signal_rationale||"",keyDiscoveryLabel:"Key Discovery",keyDiscovery:b.key_discovery||"",
    primaryTension:b.primary_tension||"",roomShouldDiscuss:b.room_should_discuss||[],mostLikelyToBenefit:b.most_likely_to_benefit||[],
    mostExposedToFailure:b.most_exposed_to_failure||[],nonNegotiableConditions:b.non_negotiable_conditions||[],governanceImplication:b.governance_implication||"",
    extractionFlags:b._fallback_reason?["DETERMINISTIC_FALLBACK: "+b._fallback_reason]:[]
  });
}

function governanceRecordToMarkdown(record){
  if(!record) return "(Governance Record not yet available for this module.)";
  var out=[];
  if(record.keyDiscovery) out.push("## "+(record.keyDiscoveryLabel||"Key Discovery")+"\n\n"+record.keyDiscovery);
  if(record.primaryTension) out.push("## Primary Tension\n\n"+record.primaryTension);
  if(record.headline&&record.headline!=="—"){
    var h="## "+record.headlineLabel+"\n\n"+record.headline;
    if(record.headlineRationale) h+="\n\n"+record.headlineRationale;
    out.push(h);
  }
  if(record.roomShouldDiscuss&&record.roomShouldDiscuss.length) out.push("## What the Room Should Discuss\n\n"+record.roomShouldDiscuss.map(function(x){return "- "+x;}).join("\n"));
  if(record.mostLikelyToBenefit&&record.mostLikelyToBenefit.length) out.push("## Most Likely to Benefit\n\n"+record.mostLikelyToBenefit.map(function(x){return "- "+x;}).join("\n"));
  if(record.mostExposedToFailure&&record.mostExposedToFailure.length) out.push("## Most Exposed to Failure\n\n"+record.mostExposedToFailure.map(function(x){return "- "+x;}).join("\n"));
  if(record.nonNegotiableConditions&&record.nonNegotiableConditions.length) out.push("## Non-Negotiable Conditions\n\n"+record.nonNegotiableConditions.map(function(x){return "- "+x;}).join("\n"));
  if(record.governanceImplication) out.push("## Governance Implication\n\n"+record.governanceImplication);
  if(record.extractionFlags&&record.extractionFlags.some(function(x){return /FALLBACK|COMPRESSION/i.test(x);})) out.push("## Extraction Note\n\nThis board-readable record was reconstructed deterministically from the completed technical analysis after structured extraction failed. Review the Technical Analysis for full context.");
  return out.join("\n\n");
}

function GovernanceRecord({record}){
  if(!record) return <div style={{fontSize:11,color:"#94A3B8",fontStyle:"italic"}}>Governance Record is still being derived from the completed analysis.</div>;
  var r=record,labelStyle={fontWeight:700,textTransform:"uppercase",fontSize:10,letterSpacing:1,display:"block",marginBottom:4};
  var hdr={fontWeight:700,fontSize:10,textTransform:"uppercase",letterSpacing:0.8,marginBottom:6,display:"block"};
  var item={fontSize:11,lineHeight:1.7,color:"#334155"},two={display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10};
  var hasPeople=(r.mostLikelyToBenefit&&r.mostLikelyToBenefit.length)||(r.mostExposedToFailure&&r.mostExposedToFailure.length);
  return <div style={{fontSize:11,lineHeight:1.75,color:"#334155"}}>
    {r.keyDiscovery&&<div style={{background:"#E8F5F5",border:"1px solid #0E6B6B",borderRadius:8,padding:"12px 14px",marginBottom:10}}>
      <span style={{...labelStyle,color:"#0E6B6B"}}>{r.keyDiscoveryLabel||"Key Discovery"}</span>
      <div style={{fontWeight:700,fontSize:13,color:"#0F1923"}}>{r.keyDiscovery}</div>
    </div>}
    {(r.primaryTension||r.headline!=="—")&&<div style={two}>
      {r.primaryTension&&<div style={{background:"#FEF9EE",border:"1px solid #B7770D",borderRadius:8,padding:"10px 12px"}}>
        <span style={{...hdr,color:"#B7770D"}}>Primary Tension</span><div style={item}>{r.primaryTension}</div>
      </div>}
      <div style={{background:r.headlineColor.bg,border:"1px solid "+r.headlineColor.border,borderRadius:8,padding:"10px 12px"}}>
        <span style={{...hdr,color:r.headlineColor.fg}}>{r.headlineLabel}</span>
        <div style={{fontWeight:700,fontSize:13,color:r.headlineColor.fg,marginBottom:4}}>{r.headline}</div>
        {r.headlineRationale&&<div style={item}>{r.headlineRationale}</div>}
      </div>
    </div>}
    {r.roomShouldDiscuss&&r.roomShouldDiscuss.length>0&&<div style={{marginBottom:10}}>
      <div style={{fontWeight:700,fontSize:11,color:"#1E3A4C",marginBottom:6}}>What the Room Should Discuss</div>
      {r.roomShouldDiscuss.map(function(q,i){return <div key={i} style={{fontSize:11,lineHeight:1.65,color:"#334155",paddingLeft:12,borderLeft:"2px solid #0E6B6B",marginBottom:6}}>{"• "+q}</div>;})}
    </div>}
    {hasPeople&&<div style={two}>
      <div style={{background:"#EAF7EE",border:"1px solid #1A6B3A",borderRadius:8,padding:"10px 12px"}}>
        <span style={{...hdr,color:"#1A6B3A"}}>Most Likely to Benefit</span>{(r.mostLikelyToBenefit||[]).map(function(x,i){return <div key={i} style={item}>{"• "+x}</div>;})}
      </div>
      <div style={{background:"#FDEDEC",border:"1px solid #922B21",borderRadius:8,padding:"10px 12px"}}>
        <span style={{...hdr,color:"#922B21"}}>Most Exposed to Failure</span>{(r.mostExposedToFailure||[]).map(function(x,i){return <div key={i} style={item}>{"• "+x}</div>;})}
      </div>
    </div>}
    {r.nonNegotiableConditions&&r.nonNegotiableConditions.length>0&&<div style={{background:"#FEF9EE",border:"1px solid #B7770D",borderRadius:8,padding:"10px 12px",marginBottom:10}}>
      <span style={{...hdr,color:"#B7770D"}}>Non-Negotiable Conditions</span>{r.nonNegotiableConditions.map(function(x,i){return <div key={i} style={item}>{"• "+x}</div>;})}
    </div>}
    {r.governanceImplication&&<div style={{background:"#E8F5F5",border:"1px solid #0E6B6B",borderRadius:8,padding:"10px 12px",marginBottom:10}}>
      <span style={labelStyle}>Governance Implication</span><div style={{fontWeight:700,fontSize:12,color:"#0F1923"}}>{r.governanceImplication}</div>
    </div>}
    {r.extractionFlags&&r.extractionFlags.some(function(x){return /FALLBACK|COMPRESSION/i.test(x);})&&<div style={{padding:"8px 10px",borderRadius:8,background:"#FFF7ED",border:"1px solid #FED7AA",fontSize:10,color:"#92400E"}}>
      Structured extraction required deterministic fallback. The Governance Record is source-derived; use Technical Analysis for the complete reasoning record.
    </div>}
  </div>;
}

function DirectorCard({director,output,loading,expanded,onToggle,confidence,onExport,govRecord,govView,setGovView}) {
  var signal = output ? classifyDirectorSignal(output) : null;
  var isFailed = signal === "FAILED";
  var sigColor=signal==="PROCEED"?"#059669":signal==="CAUTION"?"#D97706":signal==="HALT"?"#DC2626":(signal==="NOT APPLICABLE"||signal==="UNDEFINED")?"#64748B":isFailed?"#DC2626":null;
  var sigBg=signal==="PROCEED"?"#D1FAE5":signal==="CAUTION"?"#FEF3C7":signal==="HALT"?"#FEE2E2":(signal==="NOT APPLICABLE"||signal==="UNDEFINED")?"#F1F5F9":isFailed?"#FEF2F2":null;
  var hasOutput=typeof output==="string"&&output.length>10;
  var isClickable=hasOutput&&!loading;
  var negativeScope = director.id==="lived" && hasOutput ? scanLivedNegativeScope(output) : null;
  return (
    <div style={{background:expanded?"#FAFBFF":"#FFFFFF",border:"1px solid "+(expanded?director.color+"66":hasOutput?"#CBD5E1":"#E2E8F0"),borderRadius:12,padding:"12px 15px",marginBottom:8,transition:"all 0.2s"}}>
      <div onClick={isClickable?onToggle:undefined} style={{display:"flex",alignItems:"center",justifyContent:"space-between",cursor:isClickable?"pointer":"default"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:32,height:32,borderRadius:9,background:director.color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}><span style={{color:director.color}}>{director.icon}</span></div>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:"#0F172A",display:"flex",alignItems:"center",gap:4}}>
              {director.label}
              <InfoTip text={director.desc}/>
            </div>
            <div style={{fontSize:11,color:loading?"#F97316":hasOutput?director.color:"#94A3B8",marginTop:1}}>{loading?"Analysing...":hasOutput?(expanded?"Click to collapse":"Click to expand"):director.desc}</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          {loading&&<Spinner color={director.color}/>}
          {isFailed&&<span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:"#FEF2F2",color:"#DC2626",border:"1px solid #FECACA"}}>FAILED</span>}
          {negativeScope&&negativeScope.flags.length>0&&<span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:"#FFFBEB",color:"#92400E",border:"1px solid #FDE68A"}}>Review suggested ({negativeScope.flags.length})</span>}
          {sigColor&&!isFailed&&isClickable&&<span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:sigBg,color:sigColor}}>{signal}</span>}
          {isClickable&&typeof onExport==="function"&&<button onClick={function(e){e.stopPropagation();onExport();}} style={{fontSize:10,padding:"3px 10px",borderRadius:7,border:"1px solid #E2E8F0",background:"#FFFFFF",color:"#64748B",cursor:"pointer"}}>Export</button>}
          {isClickable&&<span style={{color:director.color,fontSize:13,fontWeight:700,width:14,textAlign:"center",display:"inline-block",transform:expanded?"rotate(90deg)":"rotate(0deg)",transition:"transform 0.2s"}}>▶</span>}
        </div>
      </div>
      {expanded&&hasOutput&&<div style={{marginTop:12,paddingTop:12,borderTop:"2px solid "+director.color+"22"}}>
        {negativeScope&&negativeScope.flags.length>0&&<details style={{marginBottom:12,padding:12,background:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:8,fontSize:11,color:"#78350F"}}>
          <summary style={{fontWeight:700,cursor:"pointer"}}>Review suggested — {negativeScope.flags.length} pattern flag(s)</summary>
          <p>Automated pattern flag, not a confirmed Category B failure. Check the underlying record.</p>
          <p>No source verification, prospective sensitivity estimate or human adjudication has occurred. Unflagged output is not verified.</p>
          <ul>{negativeScope.flags.map(function(flag,i){return <li key={flag.rule_id+"-"+flag.start} style={{marginBottom:7}}><strong>{flag.rule_id}</strong> (line {flag.line}): “{flag.match}” — {flag.review_question}{flag.cross_section_unknown?" Canonical section expresses uncertainty; check cross-section consistency.":""}</li>;})}</ul>
        </details>}

        {govRecord&&govView&&setGovView&&<GovToggle view={govView} setView={setGovView} hasContent={true}/>}
        {(!govRecord||govView==="technical")&&<div style={{fontSize:12,lineHeight:1.8,color:"#334155"}} dangerouslySetInnerHTML={{__html:renderMd(output,director.color)}}/>}
        {govRecord&&govView==="governance"&&govRecord}
      </div>}
    </div>
  );
}


function OmittedDirectorCard({director}) {
  return (
    <div style={{background:"#FAFAFA",border:"1px dashed #E2E8F0",borderRadius:12,padding:"10px 15px",marginBottom:8,display:"flex",alignItems:"center",gap:10,opacity:0.6}}>
      <div style={{width:32,height:32,borderRadius:9,background:"#F1F5F9",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}><span style={{color:"#94A3B8"}}>{director.icon}</span></div>
      <div><div style={{fontSize:12,fontWeight:600,color:"#94A3B8"}}>{director.label}</div><div style={{fontSize:11,color:"#CBD5E0"}}>Not invoked in this run</div></div>
      <span style={{marginLeft:"auto",fontSize:10,padding:"2px 8px",borderRadius:10,background:"#F1F5F9",color:"#94A3B8",border:"1px solid #E2E8F0"}}>OMITTED</span>
    </div>
  );
}


function extractStatusBadge(content, type) {
  if (!content || content.length < 10) return null;
  var text = content;
  var label = null, col = null, bg = null;
  if (type === "reality") {
    if (/Reality friction signals identified/i.test(text)) label = "FRICTION ⚠";
    else if (/No material reality frictions/i.test(text)) label = "GROUNDED";
  } else if (type === "meta") {
    var m2 = text.match(/Integration Signal\*?\*?:?\s*\*{0,2}(HIGH|MEDIUM|LOW)\*{0,2}/i);
    if (m2) label = m2[1].toUpperCase();
  } else if (type === "surfacemap") {
    var domM = text.match(/\*\*Dominant Signal\*\*[^A-Z\n]*\n?\s*\[?(PRELIMINARY(?:[ \t]*[—-])?[ \t]+)?\[?(PROCEED|CAUTION|HALT|MIXED|UNKNOWN)\b/i);
    if (domM) label = domM[2].toUpperCase();
    else if (/high tension|highly contested/i.test(text)) label = "HIGH TENSION";
    else if (/low tension|minimal tension/i.test(text)) label = "LOW TENSION";
  } else if (type === "epistemic") {
    if (/\bSTRONG\b/.test(text)) label = "STRONG";
    else if (/\bADEQUATE\b/.test(text)) label = "ADEQUATE";
    else if (/\bWEAK\b/.test(text)) label = "WEAK";
    else if (/\bCOMPROMISED\b/.test(text)) label = "COMPROMISED";
  } else if (type === "probe") {
    if (/BOARD REASONING SOUND/i.test(text)) label = "SOUND";
    else if (/SIGNIFICANT GAPS/i.test(text)) label = "REASONING GAPS";
    else if (/CONCLUSION CHALLENGED/i.test(text)) label = "CHALLENGED";
  } else if (type === "stress") {
    var m3 = text.match(/Fragility Score[^0-9]*(\d+(?:\.\d+)?)(?:\s*\/\s*10)?/);
    if (m3) { label = "FRAGILITY "+m3[1]+"/10"; }
  } else if (type === "chair") {
    if (/Decision Brief Status[^\n]*Partial Evidence Base/i.test(text)) label = "PARTIAL ⚠";
    else if (/Decision Brief Status[^\n]*Complete/i.test(text)) label = "COMPLETE ✓";
  }
  if (!label) return null;
  if (label === "STRONG" || label === "SOUND" || label === "COMPLETE ✓" || label === "LOW TENSION" || label === "GROUNDED") { col="#059669"; bg="#D1FAE5"; }
  else if (label === "CONDITIONAL ✓") { col="#0891B2"; bg="#ECFEFF"; }
  else if (label === "ADEQUATE" || label === "PARTIAL ⚠" || label === "CAUTION" || label === "FRICTION ⚠") { col="#D97706"; bg="#FEF3C7"; }
  else if (label === "WEAK" || label === "REASONING GAPS" || label === "DEFER ⏸") { col="#DC2626"; bg="#FEE2E2"; }
  else if (label === "COMPROMISED" || label === "CHALLENGED" || label === "HALT ✗" || label === "HIGH TENSION" || label === "HALT") { col="#7C3AED"; bg="#EDE9FE"; }
  else if (/FRAGILITY/.test(label)) { var fnum=parseInt(label); col=fnum>=7?"#DC2626":fnum>=4?"#D97706":"#059669"; bg=fnum>=7?"#FEE2E2":fnum>=4?"#FEF3C7":"#D1FAE5"; }
  if (!col) { col="#64748B"; bg="#F1F5F9"; }
  return <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:8,background:bg,color:col,flexShrink:0}}>{label}</span>;
}


function Panel({title,icon,color,content,loading,onExport,badge,children,tooltip}) {
  var [open,setOpen]=useState(false);
  var hasContent=!!((typeof content==="string"&&content.length>5)||children);
  return (
    <div style={{background:"#FFFFFF",border:"1px solid "+(content?color+"40":"#E2E8F0"),borderRadius:14,marginBottom:12,boxShadow:"0 1px 4px rgba(0,0,0,0.04)"+(content?", 0 0 0 1px "+color+"10":"")}}>
      <div onClick={hasContent?function(){setOpen(!open);}:undefined} style={{display:"flex",alignItems:"center",gap:8,padding:"14px 16px",cursor:hasContent?"pointer":"default",userSelect:"none",position:"relative"}}>
        <div style={{width:28,height:28,borderRadius:8,background:color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}><span style={{color:color}}>{icon}</span></div>
        <span style={{fontSize:13,fontWeight:700,color:"#0F172A",flex:1,display:"inline-flex",alignItems:"center"}}>
          {title}
          {tooltip&&<InfoTip text={tooltip}/>}
        </span>
        {loading&&<Spinner color={color}/>}
        {badge}
        {hasContent&&!loading&&onExport&&<button onClick={function(e){e.stopPropagation();onExport();}} style={{fontSize:10,padding:"3px 10px",borderRadius:7,border:"1px solid #E2E8F0",background:"#FFFFFF",color:"#64748B",cursor:"pointer"}}>Export</button>}
        {hasContent&&!loading&&<span style={{color:color,fontSize:13,fontWeight:700,display:"inline-block",transform:open?"rotate(90deg)":"rotate(0deg)",transition:"transform 0.2s",flexShrink:0}}>▶</span>}
      </div>
      {open&&hasContent&&<div style={{padding:"0 16px 16px",borderTop:"1px solid "+color+"18"}}>
        {content&&<div style={{paddingTop:14,fontSize:12,lineHeight:1.85,color:"#334155",whiteSpace:"pre-wrap"}} dangerouslySetInnerHTML={{__html:renderMd(content,color)}}/>}
        {children&&<div style={{paddingTop:content?12:14}}>{children}</div>}
      </div>}
      {!hasContent&&!loading&&<div style={{padding:"0 16px 12px",fontSize:12,color:"#94A3B8",fontStyle:"italic"}}>Awaiting prior stage...</div>}
    </div>
  );
}


function ChairDialogue({dialogueSystem,dialogueHistory,onDialogueHistory}) {
  var [input,setInput]=useState("");
  var [responding,setResponding]=useState(false);
  var [dialogError,setDialogError]=useState("");
  var bottomRef=useRef(null);
  async function send(text){
    var msg=(text||input).trim();
    if(!msg||responding) return;
    setInput(""); setDialogError("");
    var userMsg={role:"user",content:msg};
    var next=dialogueHistory.concat([userMsg]);
    onDialogueHistory(next);
    setResponding(true);
    try {
      var reply=await callClaudeChat(dialogueSystem,next);
      onDialogueHistory(next.concat([{role:"assistant",content:reply}]));
      setTimeout(function(){if(bottomRef.current) bottomRef.current.scrollIntoView({behavior:"smooth"});},100);
    } catch(e){ setDialogError(e.message); }
    setResponding(false);
  }
  return (
    <div style={{marginTop:18,borderTop:"1px solid rgba(14,165,233,0.18)",paddingTop:16}}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
        <span style={{fontSize:12,color:"#0369A1",fontWeight:700}}>Chair Dialogue</span>
        <span style={{fontSize:11,color:"#94A3B8"}}>— push back, ask follow-ups, present new information</span>
      </div>
      {dialogueHistory.length===0&&<div style={{marginBottom:12}}>
        <div style={{fontSize:11,color:"#94A3B8",marginBottom:7}}>Suggested questions:</div>
        <div style={{display:"flex",flexDirection:"column",gap:5}}>
          {SUGGESTED_PUSHBACKS.map(function(s,i){return <button key={i} onClick={function(){send(s);}} style={{fontSize:11,padding:"7px 12px",borderRadius:8,background:"transparent",border:"1px solid rgba(14,165,233,0.15)",color:"#64748B",cursor:"pointer",textAlign:"left",lineHeight:1.5}}>{s}</button>;})}
        </div>
      </div>}
      {dialogueHistory.length>0&&<div style={{maxHeight:460,overflowY:"auto",display:"flex",flexDirection:"column",gap:10,marginBottom:12}}>
        {dialogueHistory.map(function(msg,i){
          return <div key={i} style={{display:"flex",gap:9,alignItems:"flex-start"}}>
            <div style={{width:26,height:26,borderRadius:7,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,background:msg.role==="user"?"#F1F5F9":"rgba(14,165,233,0.1)",border:msg.role==="user"?"1px solid #E2E8F0":"1px solid #BFDBFE",color:msg.role==="user"?"#334155":"#0369A1"}}>{msg.role==="user"?"U":"C"}</div>
            <div style={{flex:1,borderRadius:10,padding:"9px 12px",background:msg.role==="user"?"#FFFFFF":"rgba(14,165,233,0.03)",border:"1px solid "+(msg.role==="user"?"#F1F5F9":"rgba(14,165,233,0.12)")}}>
              <div style={{fontSize:10,fontWeight:700,letterSpacing:0.6,marginBottom:5,color:msg.role==="user"?"#94A3B8":"#0369A1"}}>{msg.role==="user"?"DECISION-MAKER":"CHAIR"}</div>
              <div style={{fontSize:12,lineHeight:1.75,color:"#334155",whiteSpace:"pre-wrap"}} dangerouslySetInnerHTML={{__html:renderMd(msg.content,msg.role==="user"?"#64748B":"#0EA5E9")}}/>
            </div>
          </div>;
        })}
        {responding&&<div style={{display:"flex",gap:9}}><div style={{width:26,height:26,borderRadius:7,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:"#DBEAFE",border:"1px solid #BFDBFE",color:"#0369A1",fontSize:11}}>C</div><div style={{padding:"10px 12px",background:"#EFF6FF",border:"1px solid #BFDBFE",borderRadius:10}}><Spinner color="#0EA5E9"/></div></div>}
        <div ref={bottomRef}/>
      </div>}
      {dialogError&&<div style={{marginBottom:8,padding:"7px 11px",borderRadius:7,background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.3)",color:"#F87171",fontSize:11}}>⚠ {dialogError}</div>}
      <div style={{display:"flex",gap:8,alignItems:"flex-end"}}>
        <textarea value={input} onChange={function(e){setInput(e.target.value);}} disabled={responding}
          placeholder="Challenge the recommendation, present new information, or ask the Chair to resolve tensions..."
          onKeyDown={function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
          style={{flex:1,minHeight:58,maxHeight:120,background:"#F8FAFC",border:"1px solid rgba(14,165,233,0.18)",borderRadius:9,padding:"8px 12px",color:"#334155",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
        <button onClick={function(){send();}} disabled={responding||!input.trim()} style={{padding:"10px 18px",borderRadius:9,border:"none",fontSize:12,fontWeight:600,flexShrink:0,alignSelf:"flex-end",background:(responding||!input.trim())?"#F1F5F9":"linear-gradient(135deg,#0EA5E9,#0369A1)",color:(responding||!input.trim())?"#94A3B8":"#FFFFFF"}}>{responding?"...":"Send"}</button>
      </div>
      <div style={{marginTop:4,fontSize:10,color:"#334155"}}>Enter to send · Shift+Enter for new line</div>
    </div>
  );
}


function OrientationPanel({open,onToggle,analysisMode,onSelectMode}) {
  return (
    <div style={{background:"#FFFFFF",border:"1px solid #BFDBFE",borderRadius:16,marginBottom:16,boxShadow:"0 1px 6px rgba(0,0,0,0.05)",overflow:"hidden"}}>
      <button onClick={onToggle} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"14px 18px",border:"none",background:"linear-gradient(135deg,#F8FAFC,#EFF6FF)",cursor:"pointer",textAlign:"left"}}>
        <div>
          <div style={{fontSize:10,letterSpacing:1.3,color:"#0369A1",textTransform:"uppercase",fontWeight:800,marginBottom:3}}>Orientation</div>
          <div style={{fontSize:14,fontWeight:800,color:"#0F172A"}}>How PHDSS works — and where its authority stops</div>
        </div>
        <span style={{fontSize:11,color:"#0369A1",fontWeight:700,flexShrink:0}}>{open?"Hide":"Show"}</span>
      </button>
      {open&&<div style={{padding:"18px"}}>
        <div style={{fontSize:13,lineHeight:1.75,color:"#0F172A",fontWeight:650,marginBottom:16}}>{PHDSS_NORTH_STAR}</div>

        <div style={{padding:"12px 14px",borderRadius:11,background:"#F8FAFC",border:"1px solid #E2E8F0",marginBottom:16}}>
          <div style={{fontSize:10,fontWeight:800,color:"#475569",textTransform:"uppercase",letterSpacing:0.8,marginBottom:8}}>Authority chain</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:8}}>
            {ORIENTATION_AUTHORITY_CHAIN.map(function(item,i){
              return <div key={item.id} style={{padding:"10px 11px",borderRadius:9,background:"#FFFFFF",border:"1px solid #E2E8F0"}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                  <span style={{fontSize:11,fontWeight:800,color:i===3?"#059669":"#0369A1"}}>{item.label}</span>
                  <span style={{fontSize:10,color:"#94A3B8"}}>→</span>
                  <span style={{fontSize:10,fontWeight:700,color:"#475569"}}>{item.action}</span>
                </div>
                <div style={{fontSize:10.5,lineHeight:1.55,color:"#64748B"}}>{item.detail}</div>
              </div>;
            })}
          </div>
        </div>

        <div style={{marginBottom:16}}>
          <div style={{fontSize:10,fontWeight:800,color:"#475569",textTransform:"uppercase",letterSpacing:0.8,marginBottom:8}}>Reasoning flow</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:7}}>
            {ORIENTATION_FLOW.map(function(item,i){
              return <div key={item.id} style={{position:"relative",padding:"10px 11px",borderRadius:9,background:i===3?"#EFF6FF":"#F8FAFC",border:"1px solid "+(i===3?"#BFDBFE":"#E2E8F0")}}>
                <div style={{fontSize:9,color:"#94A3B8",fontWeight:800,marginBottom:3}}>{String(i+1).padStart(2,"0")}</div>
                <div style={{fontSize:11,fontWeight:800,color:i===3?"#0369A1":"#0F172A",marginBottom:4}}>{item.label}</div>
                <div style={{fontSize:10,lineHeight:1.5,color:"#64748B"}}>{item.detail}</div>
              </div>;
            })}
          </div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:10,marginBottom:16}}>
          <div style={{padding:"12px 14px",borderRadius:10,background:"#F0FDF4",border:"1px solid #BBF7D0"}}>
            <div style={{fontSize:10,fontWeight:800,color:"#047857",textTransform:"uppercase",letterSpacing:0.7,marginBottom:7}}>Use PHDSS when</div>
            {ORIENTATION_USE_WHEN.map(function(item,i){return <div key={i} style={{display:"flex",gap:7,alignItems:"flex-start",marginBottom:i===ORIENTATION_USE_WHEN.length-1?0:6}}><span style={{fontSize:10,color:"#059669",fontWeight:800}}>✓</span><span style={{fontSize:10.5,lineHeight:1.55,color:"#475569"}}>{item}</span></div>;})}
          </div>
          <div style={{padding:"12px 14px",borderRadius:10,background:"#FFF7ED",border:"1px solid #FED7AA"}}>
            <div style={{fontSize:10,fontWeight:800,color:"#C2410C",textTransform:"uppercase",letterSpacing:0.7,marginBottom:7}}>Do not use PHDSS as</div>
            {ORIENTATION_DO_NOT_USE_AS.map(function(item,i){return <div key={i} style={{display:"flex",gap:7,alignItems:"flex-start",marginBottom:i===ORIENTATION_DO_NOT_USE_AS.length-1?0:6}}><span style={{fontSize:10,color:"#EA580C",fontWeight:800}}>×</span><span style={{fontSize:10.5,lineHeight:1.55,color:"#475569"}}>{item}</span></div>;})}
          </div>
        </div>

        <div style={{marginBottom:16}}>
          <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:10,flexWrap:"wrap",marginBottom:8}}>
            <div style={{fontSize:10,fontWeight:800,color:"#475569",textTransform:"uppercase",letterSpacing:0.8}}>Choose governance run depth</div>
            <div style={{fontSize:9.5,color:"#94A3B8"}}>Coverage and model/API cost move together; narrower coverage remains visible.</div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:8}}>
            {ORIENTATION_MODES.map(function(item){
              var selected=analysisMode===item.id;
              var col=item.id==="FULL"?"#059669":item.id==="CORE"?"#0369A1":"#7C3AED";
              return <button key={item.id} onClick={function(){onSelectMode(item.id);}} style={{textAlign:"left",padding:"11px 12px",borderRadius:10,border:"2px solid "+(selected?col:col+"33"),background:selected?col+"0D":"#FFFFFF",cursor:"pointer"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:4}}>
                  <span style={{fontSize:11,fontWeight:800,color:col}}>{item.label}</span>
                  {selected&&<span style={{fontSize:8.5,padding:"1px 6px",borderRadius:8,background:col+"18",color:col,fontWeight:800}}>SELECTED</span>}
                </div>
                <div style={{fontSize:10.5,fontWeight:700,color:"#334155",marginBottom:2}}>{item.coverage}</div>
                <div style={{fontSize:9.5,fontWeight:700,color:col,marginBottom:5}}>{item.cost}</div>
                <div style={{fontSize:10,lineHeight:1.5,color:"#64748B"}}>{item.detail}</div>
              </button>;
            })}
          </div>
        </div>

        <div style={{padding:"11px 13px",borderRadius:10,background:"#F5F3FF",border:"1px solid #DDD6FE",marginBottom:10}}>
          <div style={{fontSize:10,fontWeight:800,color:"#6D28D9",textTransform:"uppercase",letterSpacing:0.7,marginBottom:4}}>Advisory is different</div>
          <div style={{fontSize:10.5,lineHeight:1.55,color:"#5B21B6"}}>{ORIENTATION_ADVISORY_NOTE}</div>
        </div>

        <div style={{padding:"11px 13px",borderRadius:10,background:"#FFFBEB",border:"1px solid #FDE68A"}}>
          <div style={{fontSize:10,fontWeight:800,color:"#92400E",textTransform:"uppercase",letterSpacing:0.7,marginBottom:4}}>Human authority & legitimacy</div>
          <div style={{fontSize:10.5,lineHeight:1.6,color:"#78350F"}}>{ORIENTATION_LEGITIMACY_NOTE}</div>
        </div>
      </div>}
    </div>
  );
}


// --- MAIN APP -----------------------------------------------------------------
function PHDSS() {
  var [tab,setTab]=useState("board");
  var [orientationOpen,setOrientationOpen]=useState(true);
  var [decision,setDecision]=useState("");
  var [decisionSignal,setDecisionSignal]=useState("");
  var [orgContext,setOrgContext]=useState("");
  var [sessionEvidence,setSessionEvidence]=useState([]);
  var [sessionEvidenceOpen,setSessionEvidenceOpen]=useState(false);
  var [constraintsText,setConstraintsText]=useState("");
  var [evidenceLinksText,setEvidenceLinksText]=useState("");
  var [webSearch,setWebSearch]=useState(false);
  var [publicWebSearch,setPublicWebSearch]=useState(false);
  var [modeFamily,setModeFamily]=useState("GOVERNANCE");
  var [analysisMode,setAnalysisMode]=useState("FULL");
  var [advisoryMode,setAdvisoryMode]=useState("DIRECTOR_BRIEF");
  var [briefDirectorId,setBriefDirectorId]=useState("digital");
  var [lensAId,setLensAId]=useState("digital");
  var [lensBId,setLensBId]=useState("safety");
  var [chairSelectedIds,setChairSelectedIds]=useState([]);
  var [advisoryOutput,setAdvisoryOutput]=useState({});
  var [advisoryRequestRecords,setAdvisoryRequestRecords]=useState({});
  var [lensComparator,setLensComparator]=useState("");
  var [lensComparatorLoading,setLensComparatorLoading]=useState(false);
  var [advisoryDone,setAdvisoryDone]=useState(false);
  var [docs,setDocs]=useState(initDocs);
  var [fetchingIds,setFetchingIds]=useState(new Set());
  var [running,setRunning]=useState(false);
  var [done,setDone]=useState(false);
  var [partialFailure,setPartialFailure]=useState(false);
  var [dirOutputs,setDirOutputs]=useState({});
  // Governance Records are derived from the same analysis outputs, never from static scenario content.
  var [dirBriefsState,setDirBriefsState]=useState({});
  var [synthesisBriefs,setSynthesisBriefs]=useState({});
  var [dirGovViews,setDirGovViews]=useState({});
  var [synthesisGovViews,setSynthesisGovViews]=useState({});
  var [dirLoading,setDirLoading]=useState({});
  var [meta,setMeta]=useState(""); var [metaLoading,setMetaLoading]=useState(false);
  var [surfaceMap,setSurfaceMap]=useState(""); var [surfaceMapLoading,setSurfaceMapLoading]=useState(false);
  var [realityAnchor,setRealityAnchor]=useState(""); var [realityAnchorLoading,setRealityAnchorLoading]=useState(false);
  var [stress,setStress]=useState(""); var [stressLoading,setStressLoading]=useState(false);
  var [stressTestResult,setStressTestResult]=useState(null);
  var [chair,setChair]=useState(""); var [chairLoading,setChairLoading]=useState(false);
  var [epistemic,setEpistemic]=useState(""); var [epistemicLoading,setEpistemicLoading]=useState(false);
  var [probe,setProbe]=useState(""); var [probeLoading,setProbeLoading]=useState(false);
  // Synthesis output refs — always hold latest value regardless of React state flush timing.
  // Export buttons read these refs to avoid stale-closure empty-export bug (Run 12 Epistemic).
  var epistemicRef=useRef(""); var probeRef=useRef(""); var chairRef=useRef("");
  var metaRef=useRef(""); var realityAnchorRef=useRef(""); var stressRef=useRef("");
  var surfaceMapRef=useRef("");
  var dirBriefsRef=useRef({});
  var synthesisBriefsRef=useRef({});
  var [comparator,setComparator]=useState(null);
  var [ledger,setLedger]=useState([]);
  var [governanceProvenance,setGovernanceProvenance]=useState(null);
  var [autoContinue,setAutoContinue]=useState(true);
  var [stagesDone,setStagesDone]=useState(0);
  var [stageStatuses,setStageStatuses]=useState({});
  var [sessionGovernanceStatus,setSessionGovernanceStatus]=useState(null);
  var [failedSynthesisStages,setFailedSynthesisStages]=useState([]);
  var [failedMandatorySynthesisStages,setFailedMandatorySynthesisStages]=useState([]);
  var [expandedDirs,setExpandedDirs]=useState({});
  var [error,setError]=useState("");
  var [configSection,setConfigSection]=useState("directors");
  var [dialogueHistory,setDialogueHistory]=useState([]);
  var [directorResultsRef,setDirectorResultsRef]=useState([]);
  var [activeDirectorsRef,setActiveDirectorsRef]=useState(DIRECTORS);
  var [omittedDirectorsRef,setOmittedDirectorsRef]=useState([]);
  var [decisionId,setDecisionId]=useState(function(){return makeDecisionId();});


  // --- INSTRUCTION FILE STATE ---
  var [instructions,setInstructions]=useState({});
  var [instructionSources,setInstructionSources]=useState({});
  var [instrLoadState,setInstrLoadState]=useState("idle"); // idle | loading | ready | partial | failed
  var [instrProgress,setInstrProgress]=useState({loaded:0,total:21,failed:[]});


  // Load instruction files on mount
  useEffect(function(){
    setInstrLoadState("loading");
    loadAllInstructions(function(done, total){
      setInstrProgress(function(p){ return Object.assign({},p,{loaded:done,total:total}); });
    }).then(function(result){
      setInstructions(result.loaded);
      setInstructionSources(result.sources||{});
      setInstrProgress(function(p){ return Object.assign({},p,{failed:result.failed}); });
      if(result.failed.length===0) setInstrLoadState("ready");
      else if(Object.keys(result.loaded).length>0) setInstrLoadState("partial");
      else setInstrLoadState("failed");
    });
  },[]);


  var totalLoadedDocs=Object.values(docs).reduce(function(acc,arr){return acc+arr.filter(function(e){return e.content;}).length;},0);
  var hasAnyDocs=totalLoadedDocs>0;
  var dialogueSystem=done?chairDialogueSystem(docs.chair||[],decision,directorResultsRef.map(function(d){return "### "+d.label+"\n"+d.output;}).join("\n\n"),meta,stress,chair):"";


  var dirConfidence={};
  if(epistemic){
    activeDirectorsRef.forEach(function(d){
      var re=new RegExp(d.label+"[^-]*-\\s*(HIGH|MEDIUM|LOW|UNCERTAIN)","i");
      var cm=epistemic.match(re);
      if(cm) dirConfidence[d.id]=cm[1];
    });
  }


  var previewActive=resolveActiveDirectors(analysisMode, decision, chairSelectedIds);
  var previewOmitted=DIRECTORS.filter(function(d){return !previewActive.some(function(a){return a.id===d.id;});});


  function toggleChairDir(id){
    setChairSelectedIds(function(prev){
      if(prev.indexOf(id)!==-1) return prev.filter(function(x){return x!==id;});
      return prev.concat([id]);
    });
  }


  function updateRoleDocs(roleId,entries){ setDocs(function(p){return Object.assign({},p,{[roleId]:entries});}); }


  async function fetchRoleDocs(roleId){
    var toFetch=docs[roleId].filter(function(e){return e.url&&e.url.trim()&&!e.content;});
    if(!toFetch.length) return;
    setFetchingIds(function(p){return new Set(Array.from(p).concat(toFetch.map(function(e){return e.id;})));});
    for(var i=0;i<toFetch.length;i++){
      var entry=toFetch[i];
      var content=await fetchGoogleDoc(entry.url);
      var eid=entry.id;
      setDocs(function(p){var arr=p[roleId].map(function(e){return e.id===eid?Object.assign({},e,{content:content||"",status:content?"loaded":"error"}):e;}); return Object.assign({},p,{[roleId]:arr});});
      setFetchingIds(function(p){var n=new Set(p); n.delete(eid); return n;});
    }
  }


  function makeSessionEntry(type) { return { id:Math.random().toString(36).slice(2), label:"", url:"", content:"", status:"empty", type:type||"url" }; }
  function addSessionEntry(type) { setSessionEvidence(function(prev){ return prev.concat([makeSessionEntry(type)]); }); }
  function removeSessionEntry(id) { setSessionEvidence(function(prev){ return prev.filter(function(e){ return e.id!==id; }); }); }
  function updateSessionEntry(id, field, value) { setSessionEvidence(function(prev){ return prev.map(function(e){ return e.id===id?Object.assign({},e,{[field]:value}):e; }); }); }
  async function fetchSessionDoc(id) {
    var entry = sessionEvidence.find(function(e){ return e.id===id; });
    if (!entry||!entry.url.trim()) return;
    updateSessionEntry(id, "status", "fetching");
    var content = await fetchGoogleDoc(entry.url);
    if (content) { updateSessionEntry(id, "content", content); updateSessionEntry(id, "status", "loaded"); }
    else { updateSessionEntry(id, "status", "error"); }
  }


  function getSessionContext(){
    return {
      decisionSignal:decisionSignal, orgContext:orgContext,
      constraints:constraintsText.split("\n").map(function(s){return s.trim();}).filter(Boolean),
      evidenceLinks:evidenceLinksText.split("\n").map(function(s){return s.trim();}).filter(Boolean),
    };
  }


  async function runBoard(){
    if(!decision.trim()||running) return;
    setRunning(true); setDone(false); setPartialFailure(false); setError("");
    setDirOutputs({}); setDirBriefsState({}); setSynthesisBriefs({}); setDirGovViews({}); setSynthesisGovViews({});
    setMeta(""); setSurfaceMap(""); setRealityAnchor(""); setStress(""); setChair("");
    setEpistemic(""); setProbe(""); setComparator(null); setGovernanceProvenance(null);
    epistemicRef.current=""; probeRef.current=""; chairRef.current=""; metaRef.current=""; realityAnchorRef.current=""; stressRef.current=""; surfaceMapRef.current="";
    dirBriefsRef.current={}; synthesisBriefsRef.current={};
    setStagesDone(0); setStageStatuses({}); setSessionGovernanceStatus(null);
    setFailedSynthesisStages([]); setFailedMandatorySynthesisStages([]);
    setDialogueHistory([]); setDirectorResultsRef([]); setExpandedDirs({});

    var eventHandler=function(type,payload){
      // Preserve streaming evidence even when a later stage fails before a run
      // manifest can be generated. A defective run must remain exportable.
      if(type==="governance-provenance-stage"){
        setGovernanceProvenance(function(prev){
          var next=prev||{manifest:null,stages:{},compression_events:[]};
          return {...next,stages:{...next.stages,[payload.stage_id]:payload.record}};
        });
        return;
      }
      if(type==="governance-compression-event"){
        setGovernanceProvenance(function(prev){
          var next=prev||{manifest:null,stages:{},compression_events:[]};
          return {...next,compression_events:[...(next.compression_events||[]),payload.event]};
        });
        return;
      }
      if(type==="governance-provenance-manifest"){
        setGovernanceProvenance(function(prev){
          var next=prev||{manifest:null,stages:{},compression_events:[]};
          return {...next,manifest:payload.manifest,stages:payload.stages||next.stages};
        });
        return;
      }
      if(type==="active-directors"){
        setActiveDirectorsRef(payload.activeDir);
        setOmittedDirectorsRef(payload.omittedDir);
        var loading={}; payload.activeDir.forEach(function(d){loading[d.id]=true;}); setDirLoading(loading);
        return;
      }
      if(type==="director-loading"){
        setDirLoading(function(prev){var n=Object.assign({},prev);n[payload.id]=payload.loading;return n;});
        return;
      }
      if(type==="director-output"){
        setDirOutputs(function(prev){var n=Object.assign({},prev);n[payload.id]=payload.output;return n;});
        return;
      }
      if(type==="director-brief"){
        dirBriefsRef.current=Object.assign({},dirBriefsRef.current,{[payload.id]:payload.brief});
        setDirBriefsState(function(prev){var n=Object.assign({},prev);n[payload.id]=payload.brief;return n;});
        return;
      }
      if(type==="director-results"){ setDirectorResultsRef(payload.results); return; }
      if(type==="stages-done"){ setStagesDone(payload.value); return; }
      if(type==="stage-status"){
        setStageStatuses(function(prev){
          var n=Object.assign({},prev);
          n[payload.stage]={status:payload.status,error:payload.error||null,reason:payload.reason||null};
          return n;
        });
        return;
      }
      if(type==="stage-loading"){
        var loadingSetter={
          surface_map:setSurfaceMapLoading,epistemic_audit:setEpistemicLoading,meta:setMetaLoading,
          reality_anchor:setRealityAnchorLoading,probe:setProbeLoading,stress:setStressLoading,chair:setChairLoading
        }[payload.stage];
        if(loadingSetter) loadingSetter(payload.loading);
        return;
      }
      if(type==="stage-output"){
        if(payload.stage==="surface_map"){setSurfaceMap(payload.output);surfaceMapRef.current=payload.output;}
        else if(payload.stage==="epistemic_audit"){setEpistemic(payload.output);epistemicRef.current=payload.output;}
        else if(payload.stage==="meta"){setMeta(payload.output);metaRef.current=payload.output;}
        else if(payload.stage==="reality_anchor"){setRealityAnchor(payload.output);realityAnchorRef.current=payload.output;}
        else if(payload.stage==="probe"){setProbe(payload.output);probeRef.current=payload.output;}
        else if(payload.stage==="stress"){setStress(payload.output);stressRef.current=payload.output;}
        else if(payload.stage==="chair"){setChair(payload.output);chairRef.current=payload.output;}
        return;
      }
      if(type==="synthesis-brief"){
        synthesisBriefsRef.current=Object.assign({},synthesisBriefsRef.current,{[payload.key]:payload.brief});
        setSynthesisBriefs(function(prev){var n=Object.assign({},prev);n[payload.key]=payload.brief;return n;});
        return;
      }
      if(type==="stress-decision"){setStressTestResult(payload.stressDecision);return;}
      if(type==="comparator"){setComparator(payload.comparatorData);return;}
      if(type==="ledger-record"){
        setLedger(function(prev){return prev.concat([payload.record]);});
        setSessionGovernanceStatus(payload.record.session_governance_status||null);
        setFailedSynthesisStages(payload.record.failed_synthesis_stages||[]);
        setFailedMandatorySynthesisStages(payload.record.failed_mandatory_synthesis_stages||[]);
        if(payload.record.synthesis_stage_status) setStageStatuses(payload.record.synthesis_stage_status);
        return;
      }
    };

    var pipelineState=null;
    try {
      pipelineState=await runGovernancePipeline({
        decision:decision,decisionId:decisionId,decisionSignal:decisionSignal,orgContext:orgContext,
        analysisMode:analysisMode,chairSelectedIds:chairSelectedIds,docs:docs,instructions:instructions,instructionSources:instructionSources,
        webSearch:webSearch,publicWebSearch:publicWebSearch,sessionEvidence:sessionEvidence,
        autoContinue:autoContinue,totalLoadedDocs:totalLoadedDocs,instrLoadState:instrLoadState,
        ctx:getSessionContext(),priorStressTestResult:stressTestResult,
        deploymentCommit:(import.meta.env&&import.meta.env.VITE_GIT_COMMIT)||"UNRECORDED"
      },{},eventHandler);

      if(pipelineState&&pipelineState.governanceProvenance){
        setGovernanceProvenance(pipelineState.governanceProvenance);
      }

      if(pipelineState.fatalError){
        setError("Session error: "+pipelineState.fatalError.message);
        setPartialFailure(Object.keys(dirOutputs).length>0);
      } else if(pipelineState.stageErrors.length>0) {
        var runStatus=pipelineState.ledgerRecord&&pipelineState.ledgerRecord.session_governance_status;
        var issuePrefix=runStatus&&runStatus.indexOf("INCOMPLETE")===0
          ?"Session incomplete: "
          :runStatus==="COMPLETE_DEGRADED"
            ?"Completed with degraded synthesis: "
            :"Completed with partial failures: ";
        setError(issuePrefix+pipelineState.stageErrors.join(", "));
      }
    } catch(fatalErr) {
      setError("Session error: "+fatalErr.message);
      setPartialFailure(Object.keys(dirOutputs).length>0);
    } finally {
      setRunning(false); setDone(true);
      setMetaLoading(false);setSurfaceMapLoading(false);setRealityAnchorLoading(false);
      setStressLoading(false);setChairLoading(false);setEpistemicLoading(false);setProbeLoading(false);
      var activeForCleanup=(pipelineState&&pipelineState.activeDir)||activeDirectorsRef;
      var cl={}; activeForCleanup.forEach(function(d){cl[d.id]=false;}); setDirLoading(cl);
    }
  }


  async function runAdvisory(){
    if(!decision.trim()||running) return;
    setRunning(true); setDone(false); setAdvisoryDone(false); setError("");
    setAdvisoryOutput({}); setAdvisoryRequestRecords({}); setLensComparator(""); setDirOutputs({}); setDirLoading({});
    setStagesDone(0); setDirectorResultsRef([]); setExpandedDirs({});
    var ctx=getSessionContext(); var stageErrors=[];
    try {
      if(advisoryMode==="DIRECTOR_BRIEF"){
        var dir=DIRECTORS.find(function(d){return d.id===briefDirectorId;})||DIRECTORS[0];
        var loadingA={}; loadingA[dir.id]=true; setDirLoading(loadingA);
        try{
          var advisorySystemPrompt=directorBriefSystem(dir,docs[dir.id]||[],webSearch,publicWebSearch,sessionEvidence,ctx,instructions);
          var advisoryUserMessage="Advisory request: "+decision;
          var directorInstruction=(instructions&&instructions[dir.id])||"";
          var instructionContentSha256=await sha256Text(directorInstruction);
          var systemPromptSha256=await sha256Text(advisorySystemPrompt);
          var userMessageSha256=await sha256Text(advisoryUserMessage);
          var advisoryRequestRecord={
            schema:"phdss.advisory-request.v4",
            captured_at:new Date().toISOString(),
            decision_id:decisionId,
            run_type:"ADVISORY",
            advisory_mode:"DIRECTOR_BRIEF",
            director_id:dir.id,
            director_label:dir.label,
            deployment_commit:(import.meta.env&&import.meta.env.VITE_GIT_COMMIT)||"UNRECORDED",
            instruction_commit:INSTRUCTION_COMMIT,
            instruction_file:dir.id+".md",
            instruction_normalization_version:"trim_v1",
            instruction_content:directorInstruction,
            instruction_runtime_sha256:instructionContentSha256,
            model:SYNTHESIS_MODEL,
            model_settings:{max_tokens:16000,temperature:0.8,auto_continue:!!autoContinue},
            web_search:!!webSearch,
            public_web_search:!!publicWebSearch,
            session_evidence_count:sessionEvidence.length,
            director_embedded_evidence_count:(docs[dir.id]||[]).filter(function(e){return !!e.content;}).length,
            system_prompt:advisorySystemPrompt,
            system_prompt_sha256:systemPromptSha256,
            user_message:advisoryUserMessage,
            user_message_sha256:userMessageSha256,
            raw_output:null,
            raw_output_sha256:null,
            output:null,
            output_sha256:null,
            output_transform:"stripCalibrationBleed_v1",
            output_capture_stage:"post_stripCalibrationBleed_v1",
            status:"pending",
            error:null
          };
          setAdvisoryRequestRecords(function(p){var n=Object.assign({},p);n[dir.id]=advisoryRequestRecord;return n;});
          var rawBriefOut=await callClaude_synthesis(advisorySystemPrompt,advisoryUserMessage,autoContinue,webSearch||publicWebSearch);
          var rawBriefOutSha256=await sha256Text(rawBriefOut);
          var briefOut=stripCalibrationBleed(rawBriefOut);
          var briefOutSha256=await sha256Text(briefOut);
          advisoryRequestRecord=Object.assign({},advisoryRequestRecord,{
            response_captured_at:new Date().toISOString(),
            raw_output:rawBriefOut,
            raw_output_sha256:rawBriefOutSha256,
            output:briefOut,
            output_sha256:briefOutSha256,
            status:"success",
            error:null
          });
          setAdvisoryRequestRecords(function(p){var n=Object.assign({},p);n[dir.id]=advisoryRequestRecord;return n;});
          setDirOutputs(function(p){var n=Object.assign({},p); n[dir.id]=briefOut; return n;});
          setDirectorResultsRef([Object.assign({},dir,{output:briefOut})]);
          setAdvisoryOutput(function(p){return Object.assign({},p,{[dir.id]:briefOut});});
        }catch(e){
          if(typeof advisoryRequestRecord!=="undefined"&&advisoryRequestRecord){
            advisoryRequestRecord=Object.assign({},advisoryRequestRecord,{response_captured_at:new Date().toISOString(),status:"failed",error:e&&e.message?e.message:String(e)});
            setAdvisoryRequestRecords(function(p){var n=Object.assign({},p);n[dir.id]=advisoryRequestRecord;return n;});
          }
          stageErrors.push(dir.label+" brief failed");
        }
        var cl={}; cl[dir.id]=false; setDirLoading(cl); setStagesDone(1);
      } else if(advisoryMode==="DUAL_LENS"){
        var dirA=DIRECTORS.find(function(d){return d.id===lensAId;})||DIRECTORS[0];
        var dirB=DIRECTORS.find(function(d){return d.id===lensBId;})||DIRECTORS[1];
        var loadingAB={}; loadingAB[dirA.id]=true; loadingAB[dirB.id]=true; setDirLoading(loadingAB);
        var outA="", outB="";
        try{ outA=stripCalibrationBleed(await callClaude_synthesis(directorBriefSystem(dirA,docs[dirA.id]||[],webSearch,publicWebSearch,sessionEvidence,ctx,instructions),"Advisory request: "+decision,autoContinue,webSearch||publicWebSearch)); setDirOutputs(function(p){var n=Object.assign({},p); n[dirA.id]=outA; return n;}); var clA={}; clA[dirA.id]=false; setDirLoading(function(p){return Object.assign({},p,clA);}); }catch(e){stageErrors.push(dirA.label+" failed");}
        await new Promise(function(r){setTimeout(r,500);});
        try{ outB=stripCalibrationBleed(await callClaude_synthesis(directorBriefSystem(dirB,docs[dirB.id]||[],webSearch,publicWebSearch,sessionEvidence,ctx,instructions),"Advisory request: "+decision,autoContinue,webSearch||publicWebSearch)); setDirOutputs(function(p){var n=Object.assign({},p); n[dirB.id]=outB; return n;}); var clB={}; clB[dirB.id]=false; setDirLoading(function(p){return Object.assign({},p,clB);}); }catch(e){stageErrors.push(dirB.label+" failed");}
        setDirectorResultsRef([Object.assign({},dirA,{output:outA}),Object.assign({},dirB,{output:outB})]); setStagesDone(1);
        if(outA&&outB){
          try{ setLensComparatorLoading(true); var lensOut=await callClaude_synthesis(lensComparatorSystem(dirA,dirB,docs.meta||[],webSearch,publicWebSearch,sessionEvidence,ctx,instructions),"Advisory request: "+decision+"\n\n"+dirA.label+" Briefing:\n"+outA+"\n\n"+dirB.label+" Briefing:\n"+outB,autoContinue,webSearch||publicWebSearch); setLensComparator(lensOut); }catch(e){stageErrors.push("Lens Comparator failed");} setLensComparatorLoading(false);
        }
        setStagesDone(2);
      }
      setAdvisoryDone(true);
      if(stageErrors.length>0) setError("Advisory completed with issues: "+stageErrors.join(", "));
    }catch(fatalErr){ setError("Advisory error: "+fatalErr.message); }
    finally{ setRunning(false); var cl2={}; DIRECTORS.forEach(function(d){cl2[d.id]=false;}); setDirLoading(cl2); }
  }


  function resetAdvisory(){
    setDecision(""); setDecisionSignal(""); setOrgContext(""); setConstraintsText(""); setEvidenceLinksText("");
    setAdvisoryDone(false); setRunning(false); setAdvisoryOutput({}); setAdvisoryRequestRecords({}); setLensComparator("");
    setDirOutputs({}); setStagesDone(0); setError(""); setDirectorResultsRef([]);
    dirBriefsRef.current={}; synthesisBriefsRef.current={};
    setExpandedDirs({}); setDecisionId(makeDecisionId());
  }


  function rescueSession(){
    if(Object.keys(dirOutputs).length===0) return;
    var rescueResults=activeDirectorsRef.filter(function(dir){return dirOutputs[dir.id];}).map(function(dir){return Object.assign({},dir,{output:dirOutputs[dir.id]});});
    if(rescueResults.length>0){
      try{
        var rescueRecord=buildLedgerRecord({
          decisionId:decisionId,decision:decision,decisionSignal:decisionSignal,orgContext:orgContext,
          webSearch:webSearch,totalLoadedDocs:totalLoadedDocs,sessionEvidence:sessionEvidence,instrLoadState:instrLoadState,
          results:rescueResults,metaOut:meta,stressOut:stress,chairOut:chair,epistemicOut:epistemic,probeOut:probe,
          comparatorData:comparator,activeDir:activeDirectorsRef,omittedDir:omittedDirectorsRef,mode:analysisMode,
          stressResult:null,surfaceMapOut:surfaceMapRef.current,realityAnchorOut:realityAnchorRef.current,
          dirBriefs:dirBriefsRef.current,synthesisBriefs:synthesisBriefsRef.current
        });
        setLedger(function(prev){return prev.concat([rescueRecord]);});
      }catch(e){}
    }
    setRunning(false);setDone(true);setPartialFailure(false);setError("");
    setMetaLoading(false);setSurfaceMapLoading(false);setRealityAnchorLoading(false);
    setStressLoading(false);setChairLoading(false);setEpistemicLoading(false);setProbeLoading(false);
    var cl={}; activeDirectorsRef.forEach(function(d){cl[d.id]=false;}); setDirLoading(cl);
  }


  function reset(){
    setDecision("");setDecisionSignal("");setOrgContext("");setConstraintsText("");setEvidenceLinksText("");
    setDone(false);setRunning(false);
    setDirOutputs({});setDirBriefsState({});setSynthesisBriefs({});setDirGovViews({});setSynthesisGovViews({});
    setMeta("");setSurfaceMap("");setRealityAnchor("");setStress("");setChair("");
    setEpistemic("");setProbe("");setComparator(null);
    setStagesDone(0);setStageStatuses({});setSessionGovernanceStatus(null);
    setFailedSynthesisStages([]);setFailedMandatorySynthesisStages([]);
    setError("");setDialogueHistory([]);setDirectorResultsRef([]);setStressTestResult(null);setSessionEvidenceOpen(false);
    setActiveDirectorsRef(DIRECTORS);setOmittedDirectorsRef([]);
    setExpandedDirs({}); setDecisionId(makeDecisionId());
  }


  var hasStarted=(running||done||Object.keys(dirOutputs).length>0)&&modeFamily==="GOVERNANCE";
  var advisoryStarted=(running||advisoryDone||Object.keys(dirOutputs).length>0)&&modeFamily==="ADVISORY";
  var participationDisclosureVisible=hasStarted&&activeDirectorsRef.some(function(d){return d.id==="lived";});
  var chairResolvedIds=resolveChairDirectors(chairSelectedIds).map(function(d){return d.id;});
  var chairAutoAdded=MANDATORY_DIRECTOR_IDS.filter(function(id){return chairSelectedIds.indexOf(id)===-1;});

  var resolvedSessionStatus=sessionGovernanceStatus||(done&&error?"INCOMPLETE":done?"COMPLETE":null);
  var sessionStatusPresentation=(function(){
    if(running) return {label:chair?"FINALISING...":"IN SESSION",bg:"#FFF7ED",border:"#FED7AA",dot:"#F97316",fg:"#C2410C"};
    if(!done) return {label:"READY",bg:"#F8FAFC",border:"#E2E8F0",dot:"#334155",fg:"#94A3B8"};
    if(resolvedSessionStatus==="INCOMPLETE_MANDATORY_SYNTHESIS_FAILURE"||resolvedSessionStatus==="INCOMPLETE") return {label:"INCOMPLETE",bg:"#FEF2F2",border:"#FECACA",dot:"#DC2626",fg:"#B91C1C"};
    if(resolvedSessionStatus==="COMPLETE_DEGRADED") return {label:"DEGRADED",bg:"#FFFBEB",border:"#FDE68A",dot:"#D97706",fg:"#92400E"};
    if(resolvedSessionStatus==="COMPLETE_PARTIAL_EVIDENCE") return {label:"PARTIAL",bg:"#FFFBEB",border:"#FDE68A",dot:"#D97706",fg:"#92400E"};
    return {label:"COMPLETE",bg:"#F0FDF4",border:"#BBF7D0",dot:"#22C55E",fg:"#15803D"};
  })();
  var stageStatusKeyByUiId={surfacemap:"surface_map",epistemic:"epistemic_audit",meta:"meta",reality:"reality_anchor",probe:"probe",stress:"stress",chair:"chair"};
  var synthesisStageLabels={surface_map:"Surface Map",epistemic_audit:"Epistemic Audit",meta:"META",reality_anchor:"Reality Anchor",probe:"Adversarial Probe",stress:"Stress Test",chair:"Chair",comparator:"Comparator"};
  var chairPanelBadge=failedMandatorySynthesisStages.length>0
    ? <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:8,background:"#FEE2E2",color:"#DC2626",flexShrink:0}}>INCOMPLETE ✕</span>
    : resolvedSessionStatus==="COMPLETE_DEGRADED"
      ? <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:8,background:"#FEF3C7",color:"#D97706",flexShrink:0}}>DEGRADED ⚠</span>
      : extractStatusBadge(chair,"chair");


  // Instruction file status banner
  var instrBanner = null;
  var instrLoadedCount = Object.keys(instructions).length;
  if(instrLoadState==="loading"){
    instrBanner = <div style={{marginBottom:12,padding:"8px 14px",borderRadius:9,background:"#EFF6FF",border:"1px solid #BFDBFE",display:"flex",alignItems:"center",gap:8,fontSize:11,color:"#0369A1"}}>
      <span style={{display:"inline-block",width:10,height:10,border:"2px solid #BFDBFE",borderTopColor:"#0369A1",borderRadius:"50%",animation:"spin 0.8s linear infinite",flexShrink:0}}/>
      Loading instruction files from GitHub… {instrProgress.loaded}/{instrProgress.total}
    </div>;
  } else if(instrLoadState==="ready"){
    instrBanner = <div style={{marginBottom:12,padding:"8px 14px",borderRadius:9,background:"#F0FDF4",border:"1px solid #BBF7D0",display:"flex",alignItems:"center",gap:8,fontSize:11,color:"#059669"}}>
      ✓ {instrLoadedCount}/21 instruction files loaded from GitHub
    </div>;
  } else if(instrLoadState==="partial"){
    instrBanner = <div style={{marginBottom:12,padding:"8px 14px",borderRadius:9,background:"#FFFBEB",border:"1px solid #FDE68A",fontSize:11,color:"#92400E"}}>
      ⚠ {instrLoadedCount}/21 files loaded. Fallback inline prompts for: {instrProgress.failed.join(", ")}
    </div>;
  } else if(instrLoadState==="failed"){
    instrBanner = <div style={{marginBottom:12,padding:"8px 14px",borderRadius:9,background:"#FEF2F2",border:"1px solid #FECACA",fontSize:11,color:"#DC2626"}}>
      ✗ Could not load GitHub instruction files. Using inline fallback prompts. Check that your repo is public and files are committed.
    </div>;
  }


  return (
    <div style={{minHeight:"100vh",background:"#F0F4F8",color:"#1A202C",fontFamily:"system-ui,sans-serif"}}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg);}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
        *{box-sizing:border-box;margin:0;padding:0;}
        textarea,input,button{font-family:inherit;}
        ::-webkit-scrollbar{width:5px;height:5px;}
        ::-webkit-scrollbar-track{background:#F0F4F8;}
        ::-webkit-scrollbar-thumb{background:#CBD5E0;border-radius:4px;}
        textarea:focus,input:focus{outline:none;}
      `}</style>


      <div style={{position:"sticky",top:0,zIndex:50,background:"rgba(255,255,255,0.96)",backdropFilter:"blur(16px)",borderBottom:"1px solid #E2E8F0",padding:"0 20px",display:"flex",alignItems:"center",justifyContent:"space-between",height:56,boxShadow:"0 1px 6px rgba(0,0,0,0.06)",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:32,height:32,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,#0EA5E9,#0369A1)",fontSize:14,color:"#FFFFFF",fontWeight:700}}>P</div>
          <div>
            <div style={{fontSize:14,fontWeight:700,color:"#0F172A"}}>PHDSS</div>
            <div style={{fontSize:9,color:"#94A3B8",letterSpacing:1,textTransform:"uppercase"}}>Public Health Decision Stewardship</div>
          </div>
          {instrLoadState==="ready"&&<span style={{fontSize:9,padding:"2px 7px",borderRadius:8,background:"#D1FAE5",color:"#059669",fontWeight:600,letterSpacing:0.5}}>GitHub ✓</span>}
          {instrLoadState==="partial"&&<span style={{fontSize:9,padding:"2px 7px",borderRadius:8,background:"#FEF3C7",color:"#92400E",fontWeight:600,letterSpacing:0.5}}>GitHub partial</span>}
          {instrLoadState==="failed"&&<span style={{fontSize:9,padding:"2px 7px",borderRadius:8,background:"#FEE2E2",color:"#DC2626",fontWeight:600,letterSpacing:0.5}}>Inline fallback</span>}
          {instrLoadState==="loading"&&<span style={{fontSize:9,padding:"2px 7px",borderRadius:8,background:"#DBEAFE",color:"#0369A1",fontWeight:600,letterSpacing:0.5}}>Loading…</span>}
        </div>
        <div style={{display:"flex",gap:2,background:"#F1F5F9",borderRadius:10,padding:3}}>
          {[["board","Board"],["dashboard","Transparency"],["ledger","Ledger"],["config","Configure"]].map(function(pair){
            var id=pair[0],label=pair[1];
            return <button key={id} onClick={function(){setTab(id);}} style={{padding:"6px 14px",borderRadius:8,border:"none",fontSize:11,fontWeight:600,background:tab===id?"#FFFFFF":"transparent",color:tab===id?"#0F172A":"#64748B",boxShadow:tab===id?"0 1px 4px rgba(0,0,0,0.1)":"none",transition:"all 0.15s"}}>{label}{id==="ledger"&&ledger.length>0?<span style={{marginLeft:4,fontSize:9,padding:"1px 5px",borderRadius:8,background:"#EDE9FE",color:"#6D28D9"}}>{ledger.length}</span>:null}{id==="dashboard"&&modeFamily==="GOVERNANCE"&&(done||Object.keys(dirOutputs).length>0)?<span style={{marginLeft:4,fontSize:9,padding:"1px 5px",borderRadius:8,background:"#D1FAE5",color:"#065F46"}}>LIVE</span>:null}</button>;
          })}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {hasStarted&&modeFamily==="GOVERNANCE"&&<ModeBadge mode={analysisMode}/>}
          <span style={{fontSize:9,color:"#94A3B8",fontFamily:"monospace"}}>{decisionId}</span>
          <div style={{display:"flex",alignItems:"center",gap:5,padding:"4px 10px",borderRadius:20,background:sessionStatusPresentation.bg,border:"1px solid "+sessionStatusPresentation.border}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:sessionStatusPresentation.dot,animation:running?"pulse 1.2s infinite":"none"}}/>
            <span style={{fontSize:9,fontWeight:600,color:sessionStatusPresentation.fg,letterSpacing:0.8}}>{sessionStatusPresentation.label}</span>
          </div>
        </div>
      </div>


      <div style={{maxWidth:1100,margin:"0 auto",padding:"20px 16px"}}>

        {participationDisclosureVisible&&<div data-governance-notice="participation-verification" style={{marginBottom:14,padding:"10px 14px",borderRadius:10,background:"#FFF7ED",border:"1px solid #FED7AA",borderLeft:"4px solid #F97316",fontSize:11,color:"#9A3412",lineHeight:1.55}}>
          <div style={{fontWeight:800,marginBottom:3}}>Participation verification required</div>
          <div>Participation status is currently inferred by the model from supplied evidence and is not independently verified. Before relying on a claim that affected people participated, a human reviewer must verify it against the documented engagement record.</div>
        </div>}


        {tab==="dashboard"&&
          <div style={{animation:"fadeIn 0.3s ease"}}>
            {modeFamily==="ADVISORY"?
              <div style={{textAlign:"center",padding:"80px 20px"}}>
                <div style={{fontSize:13,color:"#7C3AED",fontWeight:700,marginBottom:8}}>Advisory Mode Active</div>
                <div style={{fontSize:12,color:"#334155",marginBottom:20,maxWidth:400,margin:"0 auto 20px"}}>The Transparency Dashboard is only available for Governance Runs.</div>
                <button onClick={function(){setModeFamily("GOVERNANCE");setTab("board");}} style={{padding:"9px 22px",borderRadius:8,border:"none",background:"linear-gradient(135deg,#0EA5E9,#0369A1)",color:"#FFFFFF",fontSize:12,fontWeight:600}}>Switch to Governance Run</button>
              </div>
            :(done||Object.keys(dirOutputs).length>0)?
              <TransparencyDashboard decision={decision} dirOutputs={dirOutputs} meta={meta} stress={stress} chair={chair} epistemic={epistemic} probe={probe} dialogueHistory={dialogueHistory} totalLoadedDocs={totalLoadedDocs} webSearch={webSearch} decisionId={decisionId} decisionSignal={decisionSignal} orgContext={orgContext} comparator={comparator} running={running} done={done} surfaceMap={surfaceMap} realityAnchor={realityAnchor} analysisMode={analysisMode} activeDirectors={activeDirectorsRef} omittedDirectors={omittedDirectorsRef} stressTestResult={stressTestResult} sessionGovernanceStatus={sessionGovernanceStatus} stageStatuses={stageStatuses} failedSynthesisStages={failedSynthesisStages} failedMandatorySynthesisStages={failedMandatorySynthesisStages}/>
            :
              <div style={{textAlign:"center",padding:"80px 20px"}}>
                <div style={{fontSize:13,color:"#94A3B8",fontWeight:600,marginBottom:8}}>No session data yet</div>
                <button onClick={function(){setTab("board");}} style={{padding:"9px 22px",borderRadius:8,border:"none",background:"linear-gradient(135deg,#0EA5E9,#0369A1)",color:"#FFFFFF",fontSize:12,fontWeight:600}}>Go to Board</button>
              </div>
            }
          </div>
        }


        {tab==="ledger"&&
          <div style={{animation:"fadeIn 0.3s ease"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
              <div><div style={{fontSize:13,fontWeight:700,color:"#0F172A",marginBottom:3}}>Decision Ledger</div><div style={{fontSize:12,color:"#64748B"}}>{ledger.length} decision{ledger.length!==1?"s":""} recorded this session.</div></div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                {governanceProvenance&&(governanceProvenance.manifest||Object.keys(governanceProvenance.stages||{}).length||governanceProvenance.compression_events&&governanceProvenance.compression_events.length)&&<button onClick={async function(){
  try {
    var manifest=governanceProvenance.manifest||null;
    var decisionKey=manifest&&manifest.decision_id||decisionId;
    var ledgerRecord=ledger.find(function(rec){return rec.decision_id===decisionKey;})||null;
    var bundle=await createGovernanceExportBundle({
      manifest:manifest,
      stages:governanceProvenance.stages||{},
      compression_events:governanceProvenance.compression_events||[],
      ledger_record:ledgerRecord
    });
    downloadJson("PHDSS_"+bundle.decision_id+"_governance_bundle"+(bundle.status==="INCOMPLETE/INVALID"?"_INCOMPLETE":"")+".json",bundle);
  } catch(exportError) {
    window.alert("Governance export blocked: "+(exportError&&exportError.message||String(exportError)));
  }
}} style={{padding:"8px 18px",borderRadius:8,border:"1px solid #C4B5FD",background:"#F5F3FF",color:"#6D28D9",fontSize:12,fontWeight:600,cursor:"pointer"}}>Export Provenance</button>}
                {ledger.length>0&&<button onClick={function(){downloadJson("phdss-ledger_"+new Date().toISOString().slice(0,10)+(ledger.length>1?"__"+ledger.length+"_":"")+".json",{schema_version:LEDGER_SCHEMA,generated_at:new Date().toISOString(),record_count:ledger.length,decisions:ledger});}} style={{padding:"8px 18px",borderRadius:8,border:"none",background:"linear-gradient(135deg,#A78BFA,#7C3AED)",color:"#FFFFFF",fontSize:12,fontWeight:600,cursor:"pointer"}}>Export JSON</button>}
              </div>
            </div>
            {ledger.length===0?<div style={{textAlign:"center",padding:"60px 20px"}}><div style={{fontSize:13,color:"#94A3B8"}}>No decisions recorded yet.</div></div>
            :ledger.map(function(rec){
              return (
                <div key={rec.decision_id} style={{background:"#FFFFFF",border:"1px solid rgba(167,139,250,0.2)",borderRadius:14,padding:18,marginBottom:14}}>
                  <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:10}}>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4,flexWrap:"wrap"}}>
                        <span style={{fontSize:10,fontFamily:"monospace",color:"#A78BFA"}}>{rec.decision_id}</span>
                        <ModeBadge mode={rec.analysis_mode||"FULL"}/>
                        <span style={{fontSize:10,padding:"2px 7px",borderRadius:8,background:"#F1F5F9",color:"#64748B",fontWeight:600}}>{rec.coverage_ratio} directors</span>
                        {rec.instruction_source&&<span style={{fontSize:9,padding:"1px 6px",borderRadius:7,background:rec.instruction_source==="github"?"#D1FAE5":rec.instruction_source==="github_partial"?"#FEF3C7":"#F1F5F9",color:rec.instruction_source==="github"?"#059669":rec.instruction_source==="github_partial"?"#92400E":"#64748B",fontWeight:600}}>{rec.instruction_source}</span>}
                      </div>
                      {rec.decision_brief_status&&<div style={{marginBottom:6,padding:"7px 11px",borderRadius:8,background:rec.decision_brief_status.indexOf("Partial Evidence Base")!==-1?"#FFFBEB":"#EFF6FF",border:"1px solid "+(rec.decision_brief_status.indexOf("Partial Evidence Base")!==-1?"#FDE68A":"#BFDBFE"),borderLeft:"3px solid "+(rec.decision_brief_status.indexOf("Partial Evidence Base")!==-1?"#B45309":"#0369A1")}}>
                        <span style={{fontSize:10,fontWeight:700,color:"#64748B",textTransform:"uppercase",letterSpacing:0.5,display:"block",marginBottom:2}}>Decision Brief Status</span>
                        <span style={{fontSize:11,fontWeight:700,color:rec.decision_brief_status.indexOf("Partial Evidence Base")!==-1?"#B45309":"#0369A1",lineHeight:1.55}}>{rec.decision_brief_status}</span>
                      </div>}
                      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:6}}>
                        {rec.instruction_commit&&<span style={{fontSize:9,padding:"2px 6px",borderRadius:7,background:"#F1F5F9",color:"#475569",fontFamily:"monospace"}}>instr {rec.instruction_commit.slice(0,8)}</span>}
                        {rec.runtime_contract&&<span style={{fontSize:9,padding:"2px 6px",borderRadius:7,background:"#F1F5F9",color:"#475569"}}>{rec.runtime_contract}</span>}
                        {rec.schema_version&&<span style={{fontSize:9,padding:"2px 6px",borderRadius:7,background:"#F1F5F9",color:"#475569"}}>schema {rec.schema_version}</span>}
                      </div>
                      <div style={{fontSize:13,fontWeight:600,color:"#0F172A",lineHeight:1.5,marginBottom:4}}>{rec.question}</div>
                    </div>
                    <div style={{fontSize:10,color:"#94A3B8",flexShrink:0,marginLeft:12}}>{new Date(rec.created_at).toLocaleString("en-AU")}</div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
                    {[
                      {label:"Signals",val:rec.proceed_count+"P "+rec.caution_count+"C "+rec.halt_count+" HALT", col:rec.halt_count>0?"#DC2626":rec.caution_count>0?"#D97706":"#059669"},
                      {label:"Epistemic",val:rec.epistemic_score||"-", col:rec.epistemic_score==="STRONG"?"#059669":rec.epistemic_score==="ADEQUATE"?"#D97706":(rec.epistemic_score==="WEAK"||rec.epistemic_score==="COMPROMISED")?"#DC2626":"#94A3B8"},
                      {label:"Probe",val:rec.probe_verdict?rec.probe_verdict.split(" ").slice(0,2).join(" "):"-", col:rec.probe_verdict==="BOARD REASONING SOUND"?"#059669":rec.probe_verdict==="SIGNIFICANT GAPS"?"#D97706":rec.probe_verdict==="CONCLUSION CHALLENGED"?"#DC2626":"#94A3B8"},
                      {label:"Fragility",val:rec.fragility_score!==null?rec.fragility_score+"/10":"-", col:rec.fragility_score>=7?"#DC2626":rec.fragility_score>=4?"#D97706":rec.fragility_score>0?"#059669":"#94A3B8"},
                    ].map(function(m){return <div key={m.label} style={{background:"#F8FAFC",border:"1px solid #E2E8F0",borderRadius:9,padding:"8px 10px",textAlign:"center"}}><div style={{fontSize:13,fontWeight:700,color:m.col||"#0F172A",marginBottom:2}}>{m.val}</div><div style={{fontSize:9,color:"#94A3B8",textTransform:"uppercase",letterSpacing:0.5}}>{m.label}</div></div>;})}
                  </div>
                </div>
              );
            })}
          </div>
        }


        {tab==="config"&&
          <div style={{animation:"fadeIn 0.3s ease"}}>
            <div style={{marginBottom:18}}>
              <div style={{fontSize:13,fontWeight:700,color:"#0F172A",marginBottom:4}}>Evidence Library</div>
              <div style={{fontSize:12,color:"#64748B"}}>Each role supports multiple documents — frameworks, policies, guidelines, standards.</div>
            </div>
            {instrBanner}
            <div style={{marginBottom:18}}><Toggle value={webSearch} onChange={function(v){setWebSearch(v); if(v) setPublicWebSearch(false);}} label="Tier 2 — Trusted Web Search" sublabel={webSearch?"Active — "+TRUSTED_DOMAINS.length+" whitelisted domains":"Off"} color="#60A5FA"/></div>
            <div style={{marginBottom:18}}>
              <Toggle value={publicWebSearch} onChange={function(v){setPublicWebSearch(v); if(v) setWebSearch(false);}} label="Tier 3 — Full Public Web Search" sublabel={publicWebSearch?"Active — unrestricted web access":"Off"} color="#F97316"/>
              {publicWebSearch&&<div style={{marginTop:6,padding:"7px 11px",borderRadius:8,background:"#FFF7ED",border:"1px solid #FED7AA",fontSize:11,color:"#92400E"}}>⚠ Tier 3 is unrestricted. Verify citations.</div>}
            </div>
            <div style={{display:"flex",gap:6,marginBottom:14}}>
              {[["directors","Board Directors"],["synthesis","Synthesis Roles"]].map(function(pair){return <button key={pair[0]} onClick={function(){setConfigSection(pair[0]);}} style={{padding:"6px 16px",borderRadius:8,border:"none",fontSize:12,fontWeight:600,background:configSection===pair[0]?"#EFF6FF":"transparent",color:configSection===pair[0]?"#0369A1":"#64748B"}}>{pair[1]}</button>;})}
              <button onClick={async function(){for(var i=0;i<ALL_ROLES.length;i++){await fetchRoleDocs(ALL_ROLES[i].id);}}} style={{marginLeft:"auto",padding:"6px 18px",borderRadius:8,border:"none",fontSize:12,fontWeight:600,background:"linear-gradient(135deg,#0EA5E9,#0369A1)",color:"#FFFFFF"}}>Fetch All Documents</button>
            </div>
            <div style={{fontSize:11,color:"#94A3B8",marginBottom:12}}>Documents must be Google Docs shared with "Anyone with the link can view".</div>
            {configSection==="directors"&&DIRECTORS.map(function(role){return <RoleConfigBlock key={role.id} role={role} entries={docs[role.id]||[makeDocEntry()]} onUpdate={updateRoleDocs} onFetchAll={fetchRoleDocs} fetchingIds={fetchingIds}/>;})}
            {configSection==="synthesis"&&SYNTHESIS_ROLES.map(function(role){return <RoleConfigBlock key={role.id} role={role} entries={docs[role.id]||[makeDocEntry()]} onUpdate={updateRoleDocs} onFetchAll={fetchRoleDocs} fetchingIds={fetchingIds}/>;})}
            <div style={{marginTop:16}}><button onClick={function(){setTab("board");}} style={{padding:"9px 22px",borderRadius:8,border:"1px solid #E2E8F0",background:"#FFFFFF",color:"#64748B",fontSize:12,fontWeight:600}}>Back to Board</button></div>
          </div>
        }


        {tab==="board"&&
          <div style={{animation:"fadeIn 0.3s ease"}}>
            {instrBanner}
            {hasStarted&&<div style={{display:"flex",gap:6,marginBottom:20}}>
              {STAGE_META.map(function(stage,i){
                var key=stageStatusKeyByUiId[stage.id];
                var status=key&&stageStatuses[key]?stageStatuses[key].status:null;
                var bg=status==="failed"?"#DC2626":status==="skipped"?"#CBD5E1":status==="success"?"#0EA5E9":i<stagesDone?"#0EA5E9":i===stagesDone&&!done?"#F59E0B":"#E2E8F0";
                var fg=status==="failed"?"#B91C1C":status==="skipped"?"#64748B":status==="success"||i<=stagesDone?"#0369A1":"#94A3B8";
                var suffix=status==="failed"?" ✕":status==="skipped"?" —":"";
                return <div key={stage.id} style={{flex:1}}><div style={{height:4,borderRadius:4,transition:"background 0.6s",background:bg}}/><div style={{fontSize:9,fontWeight:600,color:fg,marginTop:4,textAlign:"center"}}>{stage.short}{suffix}</div></div>;
              })}
            </div>}


            {!hasStarted&&!advisoryStarted&&<OrientationPanel
              open={orientationOpen}
              onToggle={function(){setOrientationOpen(function(v){return !v;});}}
              analysisMode={analysisMode}
              onSelectMode={function(mode){setModeFamily("GOVERNANCE");setAnalysisMode(mode);}}
            />}

            <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
              <span style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:hasAnyDocs?"#D1FAE5":"#F1F5F9",color:hasAnyDocs?"#065F46":"#94A3B8",border:"1px solid "+(hasAnyDocs?"#A7F3D0":"#E2E8F0")}}>Tier 1: {hasAnyDocs?totalLoadedDocs+" docs loaded":"No docs"}</span>
              {sessionEvidence.some(function(e){return e.content;})&&<span style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:"#DBEAFE",color:"#1D4ED8",border:"1px solid #BFDBFE"}}>📎 {sessionEvidence.filter(function(e){return e.content;}).length} session doc{sessionEvidence.filter(function(e){return e.content;}).length>1?"s":""}</span>}
              <span style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:webSearch?"#DBEAFE":"#F1F5F9",color:webSearch?"#1D4ED8":"#94A3B8",border:"1px solid "+(webSearch?"#BFDBFE":"#E2E8F0")}}>Tier 2: {webSearch?"Web ON":"Web OFF"}</span>
              <span style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:publicWebSearch?"#FFF7ED":"#F1F5F9",color:publicWebSearch?"#C2410C":"#94A3B8",border:"1px solid "+(publicWebSearch?"#FDBA74":"#E2E8F0")}}>Tier 3: {publicWebSearch?"Public Web ON":"Public Web OFF"}</span>
              {stressTestResult&&<span style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:stressTestResult.run?"#FEF3C7":"#F1F5F9",color:stressTestResult.run?"#92400E":"#94A3B8",border:"1px solid "+(stressTestResult.run?"#FDE68A":"#E2E8F0")}}>Stress Test: {stressTestResult.run?"TRIGGERED":"SKIPPED"}</span>}
              <span onClick={function(){setAutoContinue(function(v){return !v;});}} style={{fontSize:11,padding:"4px 10px",borderRadius:20,background:autoContinue?"#ECFDF5":"#F1F5F9",color:autoContinue?"#065F46":"#94A3B8",border:"1px solid "+(autoContinue?"#A7F3D0":"#E2E8F0"),cursor:"pointer"}}>Auto-continue {autoContinue?"ON":"OFF"}</span>
            </div>


            <div style={{background:"#FFFFFF",border:"1px solid #E2E8F0",borderRadius:16,padding:20,marginBottom:16,boxShadow:"0 1px 6px rgba(0,0,0,0.05)"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                <span style={{fontSize:10,letterSpacing:1.5,color:"#64748B",textTransform:"uppercase",fontWeight:700}}>Decision Under Review <span style={{fontSize:9,padding:"2px 7px",borderRadius:8,background:"#DBEAFE",color:"#1D4ED8",fontWeight:700,letterSpacing:0,textTransform:"none"}}>REQUIRED</span></span>
                <span style={{fontSize:9,color:"#94A3B8",fontFamily:"monospace"}}>{decisionId}</span>
              </div>
              <textarea value={decision} onChange={function(e){setDecision(e.target.value);}} disabled={running} placeholder="Describe the decision requiring governance review..." style={{width:"100%",minHeight:72,background:"#F8FAFC",border:"1px solid #E2E8F0",borderRadius:9,padding:"11px 13px",color:"#334155",fontSize:13,lineHeight:1.7,resize:"vertical",outline:"none",marginBottom:10}}/>


              {!hasStarted&&!advisoryStarted&&<div style={{marginBottom:10,display:"flex",flexWrap:"wrap",gap:6}}>
                {["Deploy AI triage screening across all emergency departments nationally","Mandate electronic health records for all GP practices within 18 months","Introduce activity-based funding for mental health inpatient services"].map(function(ex){return <button key={ex} onClick={function(){setDecision(ex);}} style={{fontSize:11,padding:"3px 10px",borderRadius:20,background:"transparent",border:"1px solid #E2E8F0",color:"#94A3B8"}}>{ex}</button>;})}
              </div>}


              {/* SESSION EVIDENCE */}
              <div style={{marginBottom:16}}>
                <button onClick={function(){setSessionEvidenceOpen(function(v){return !v;});}} style={{display:"flex",alignItems:"center",gap:7,fontSize:11,fontWeight:700,color:"#475569",background:"none",border:"none",cursor:"pointer",padding:0,marginBottom:sessionEvidenceOpen?8:0}}>
                  <span style={{width:18,height:18,borderRadius:5,background:sessionEvidence.some(function(e){return e.content;})?"#DBEAFE":"#F1F5F9",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:sessionEvidence.some(function(e){return e.content;})?"#1D4ED8":"#94A3B8",flexShrink:0}}>📎</span>
                  <span style={{textTransform:"uppercase",letterSpacing:0.8}}>Session Evidence</span>
                  {sessionEvidence.some(function(e){return e.content;})&&<span style={{fontSize:9,padding:"1px 7px",borderRadius:8,background:"#DBEAFE",color:"#1D4ED8",fontWeight:700}}>{sessionEvidence.filter(function(e){return e.content;}).length} loaded</span>}
                  <span style={{fontSize:11,color:"#94A3B8",marginLeft:2}}>{sessionEvidenceOpen?"▾":"▸"}</span>
                </button>
                {sessionEvidenceOpen&&<div style={{border:"1px solid #E2E8F0",borderRadius:11,padding:"12px 14px",background:"#F8FAFC"}}>
                  <div style={{fontSize:11,color:"#64748B",marginBottom:10,lineHeight:1.5}}>Attach tenders, legislation, business cases, or reference material. Broadcast to all Directors and synthesis modules for this run.</div>
                  {sessionEvidence.map(function(entry){
                    var isUrl=entry.type!=="paste";
                    var statusColor=entry.status==="loaded"?"#059669":entry.status==="error"?"#DC2626":entry.status==="fetching"?"#F97316":"#94A3B8";
                    var statusLabel=entry.status==="loaded"?"✓ Loaded":entry.status==="error"?"✗ Failed":entry.status==="fetching"?"Fetching...":"";
                    return (
                      <div key={entry.id} style={{background:"#FFFFFF",border:"1px solid "+(entry.content?"#BFDBFE":"#E2E8F0"),borderRadius:9,padding:"10px 12px",marginBottom:8}}>
                        <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:isUrl?7:0}}>
                          <span style={{fontSize:9,padding:"2px 7px",borderRadius:6,background:isUrl?"#EFF6FF":"#F5F3FF",color:isUrl?"#1D4ED8":"#7C3AED",fontWeight:700,flexShrink:0}}>{isUrl?"URL":"PASTE"}</span>
                          <input value={entry.label} onChange={function(e){updateSessionEntry(entry.id,"label",e.target.value);}} placeholder={isUrl?"Label (e.g. Business Case)":"Label"} style={{flex:1,background:"#F8FAFC",border:"1px solid #E2E8F0",borderRadius:6,padding:"4px 8px",fontSize:11,color:"#334155",outline:"none"}}/>
                          {statusLabel&&<span style={{fontSize:10,color:statusColor,fontWeight:600,flexShrink:0}}>{statusLabel}</span>}
                          <button onClick={function(){removeSessionEntry(entry.id);}} style={{background:"none",border:"none",color:"#CBD5E0",fontSize:14,cursor:"pointer",padding:0,lineHeight:1,flexShrink:0}}>×</button>
                        </div>
                        {isUrl&&<div style={{display:"flex",gap:6}}>
                          <input value={entry.url} onChange={function(e){updateSessionEntry(entry.id,"url",e.target.value);}} placeholder="Google Doc URL..." style={{flex:1,background:"#F8FAFC",border:"1px solid #E2E8F0",borderRadius:6,padding:"4px 8px",fontSize:11,color:"#334155",outline:"none"}}/>
                          <button onClick={function(){fetchSessionDoc(entry.id);}} disabled={!entry.url.trim()||entry.status==="fetching"} style={{padding:"4px 12px",borderRadius:6,border:"none",background:"#0369A1",color:"#FFFFFF",fontSize:11,fontWeight:600,cursor:entry.url.trim()?"pointer":"not-allowed",opacity:entry.url.trim()?1:0.5,flexShrink:0}}>Fetch</button>
                        </div>}
                        {!isUrl&&<textarea value={entry.content} onChange={function(e){updateSessionEntry(entry.id,"content",e.target.value); updateSessionEntry(entry.id,"status",e.target.value.trim()?"loaded":"empty");}} placeholder="Paste document text, data extract, or notes here..." style={{width:"100%",minHeight:80,background:"#F8FAFC",border:"1px solid #E2E8F0",borderRadius:6,padding:"6px 9px",fontSize:11,lineHeight:1.6,resize:"vertical",outline:"none",marginTop:7,boxSizing:"border-box"}}/>}
                      </div>
                    );
                  })}
                  <div style={{display:"flex",gap:7,marginTop:4}}>
                    <button onClick={function(){addSessionEntry("url");setSessionEvidenceOpen(true);}} style={{flex:1,padding:"7px 10px",borderRadius:8,border:"1px dashed #BFDBFE",background:"#EFF6FF",color:"#0369A1",fontSize:11,fontWeight:600,cursor:"pointer"}}>+ Google Doc URL</button>
                    <button onClick={function(){addSessionEntry("paste");setSessionEvidenceOpen(true);}} style={{flex:1,padding:"7px 10px",borderRadius:8,border:"1px dashed #DDD6FE",background:"#F5F3FF",color:"#7C3AED",fontSize:11,fontWeight:600,cursor:"pointer"}}>+ Paste Text</button>
                  </div>
                </div>}
              </div>


              {/* MODE FAMILY SELECTOR */}
              <div style={{marginBottom:14}}>
                <div style={{fontSize:11,fontWeight:700,color:"#475569",marginBottom:8,textTransform:"uppercase",letterSpacing:0.8}}>Run Type</div>
                <div style={{display:"flex",gap:6,marginBottom:12}}>
                  {[["GOVERNANCE","Governance Run","Structured decision analysis with full synthesis pipeline","#059669","#D1FAE5"],
                    ["ADVISORY","Advisory Run","Domain briefing without governance modules","#7C3AED","#EDE9FE"]].map(function(item){
                    var id=item[0],label=item[1],desc=item[2],col=item[3],bg=item[4];
                    var active=modeFamily===id;
                    return <button key={id} onClick={function(){if(!running){setModeFamily(id);setDone(false);setAdvisoryDone(false);}}} disabled={running}
                      style={{flex:1,padding:"10px 14px",borderRadius:10,border:"2px solid "+(active?col:col+"33"),background:active?bg:"#FFFFFF",color:active?col:col+"88",fontSize:11,fontWeight:700,cursor:running?"not-allowed":"pointer",transition:"all 0.15s",textAlign:"left"}}>
                      <div style={{marginBottom:2}}>{label}</div>
                      <div style={{fontSize:10,fontWeight:400,color:active?col:col+"55"}}>{desc}</div>
                    </button>;
                  })}
                </div>


                {modeFamily==="GOVERNANCE"&&<div>
                  <div style={{fontSize:10,fontWeight:700,color:"#64748B",textTransform:"uppercase",letterSpacing:0.6,marginBottom:6}}>Analysis Mode</div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:10}}>
                    {ANALYSIS_MODES.map(function(m){
                      var active=analysisMode===m;
                      var col=m==="FULL"?"#059669":m==="CORE"?"#0369A1":"#7C3AED";
                      var bg=m==="FULL"?"#D1FAE5":m==="CORE"?"#DBEAFE":"#EDE9FE";
                      var desc=m==="FULL"?"All 13 directors":m==="CORE"?"5 directors (adaptive)":"Custom selection";
                      var mLabel=m==="CHAIR_SPECIFIED"?"CHAIR SPECIFIED":m;
                      return <button key={m} onClick={function(){setAnalysisMode(m);}} disabled={running}
                        style={{padding:"8px 16px",borderRadius:10,border:"2px solid "+(active?col:col+"33"),background:active?bg:"#FFFFFF",color:active?col:col+"88",fontSize:11,fontWeight:700,cursor:running?"not-allowed":"pointer",transition:"all 0.15s",display:"flex",flexDirection:"column",alignItems:"flex-start",gap:2,minWidth:120}}>
                        <span>{mLabel}</span>
                        <span style={{fontSize:10,fontWeight:400,color:active?col:col+"66"}}>{desc}</span>
                      </button>;
                    })}
                  </div>
                  {analysisMode==="CORE"&&!hasStarted&&
                    <div style={{padding:"10px 12px",borderRadius:9,background:"#EFF6FF",border:"1px solid #BFDBFE"}}>
                      <div style={{fontSize:11,fontWeight:700,color:"#0369A1",marginBottom:6}}>Directors that will run:</div>
                      <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                        {previewActive.map(function(d){return <span key={d.id} style={{fontSize:10,padding:"2px 9px",borderRadius:10,background:d.color+"18",color:d.color,border:"1px solid "+d.color+"33",fontWeight:600}}>{d.icon} {d.label}</span>;})}
                      </div>
                      {previewOmitted.length>0&&<div style={{marginTop:6,fontSize:10,color:"#94A3B8"}}>Omitted: {previewOmitted.map(function(d){return d.label;}).join(", ")}</div>}
                    </div>
                  }
                  {analysisMode==="CHAIR_SPECIFIED"&&
                    <div style={{padding:"12px 14px",borderRadius:9,background:"#F5F3FF",border:"1px solid #DDD6FE"}}>
                      <div style={{fontSize:11,fontWeight:700,color:"#7C3AED",marginBottom:8}}>Select Directors — Systems &amp; Safety always included</div>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:5,marginBottom:10}}>
                        {DIRECTORS.map(function(d){
                          var sel=chairResolvedIds.indexOf(d.id)!==-1;
                          var autoAdded=chairAutoAdded.indexOf(d.id)!==-1;
                          return <div key={d.id} onClick={function(){if(!running) toggleChairDir(d.id);}}
                            style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:8,border:"2px solid "+(sel?d.color+"66":d.color+"22"),background:sel?d.color+"10":"#FFFFFF",cursor:running?"not-allowed":"pointer",transition:"all 0.12s"}}>
                            <div style={{width:18,height:18,borderRadius:5,background:sel?d.color:"#F1F5F9",border:"2px solid "+(sel?d.color:"#E2E8F0"),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:10,color:"#FFFFFF",fontWeight:700}}>{sel?"✓":""}</div>
                            <span style={{fontSize:11,fontWeight:sel?700:400,color:sel?d.color:"#64748B"}}>{d.icon} {d.label}</span>
                            {autoAdded&&<span style={{marginLeft:"auto",fontSize:9,padding:"1px 6px",borderRadius:8,background:"#FEF3C7",color:"#92400E",fontWeight:700,flexShrink:0}}>AUTO</span>}
                          </div>;
                        })}
                      </div>
                      <div style={{fontSize:11,color:"#7C3AED",fontWeight:600}}>{chairResolvedIds.length} directors selected</div>
                    </div>
                  }
                </div>}


                {modeFamily==="ADVISORY"&&<div>
                  <div style={{padding:"10px 12px",borderRadius:9,background:"#FFF7ED",border:"1px solid #FED7AA",marginBottom:10}}>
                    <span style={{fontSize:11,color:"#92400E",fontWeight:600}}>Advisory runs produce domain briefings only. No governance modules, no Chair decision, no Transparency Dashboard.</span>
                  </div>
                  <div style={{fontSize:10,fontWeight:700,color:"#64748B",textTransform:"uppercase",letterSpacing:0.6,marginBottom:6}}>Advisory Mode</div>
                  <div style={{display:"flex",gap:8,marginBottom:12}}>
                    {[["DIRECTOR_BRIEF","Director Brief","Single domain perspective","#7C3AED"],
                      ["DUAL_LENS","Dual Lens","Two directors, one comparator","#0891B2"]].map(function(item){
                      var id=item[0],label=item[1],desc=item[2],col=item[3];
                      var active=advisoryMode===id;
                      return <button key={id} onClick={function(){if(!running)setAdvisoryMode(id);}} disabled={running}
                        style={{flex:1,padding:"8px 14px",borderRadius:10,border:"2px solid "+(active?col:col+"33"),background:active?col+"12":"#FFFFFF",color:active?col:col+"88",fontSize:11,fontWeight:700,cursor:running?"not-allowed":"pointer",transition:"all 0.15s",textAlign:"left"}}>
                        <div style={{marginBottom:2}}>{label}</div>
                        <div style={{fontSize:10,fontWeight:400,color:active?col:col+"55"}}>{desc}</div>
                      </button>;
                    })}
                  </div>
                  {advisoryMode==="DIRECTOR_BRIEF"&&<div>
                    <div style={{fontSize:10,fontWeight:700,color:"#64748B",marginBottom:6,textTransform:"uppercase",letterSpacing:0.6}}>Select Director</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:5}}>
                      {DIRECTORS.map(function(d){
                        var sel=briefDirectorId===d.id;
                        return <div key={d.id} onClick={function(){if(!running)setBriefDirectorId(d.id);}}
                          style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:8,border:"2px solid "+(sel?d.color+"66":d.color+"22"),background:sel?d.color+"10":"#FFFFFF",cursor:running?"not-allowed":"pointer",transition:"all 0.12s"}}>
                          <div style={{width:18,height:18,borderRadius:"50%",background:sel?d.color:"#F1F5F9",border:"2px solid "+(sel?d.color:"#E2E8F0"),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:10,color:"#FFFFFF",fontWeight:700}}>{sel?"✓":""}</div>
                          <span style={{fontSize:11,fontWeight:sel?700:400,color:sel?d.color:"#64748B"}}>{d.icon} {d.label}</span>
                        </div>;
                      })}
                    </div>
                  </div>}
                  {advisoryMode==="DUAL_LENS"&&<div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                      {[["Lens A",lensAId,setLensAId,"#0891B2"],["Lens B",lensBId,setLensBId,"#7C3AED"]].map(function(lens){
                        var lensLabel=lens[0],lensId=lens[1],setLensId=lens[2],lensColor=lens[3];
                        return <div key={lensLabel}>
                          <div style={{fontSize:10,fontWeight:700,color:lensColor,textTransform:"uppercase",letterSpacing:0.6,marginBottom:6}}>{lensLabel}</div>
                          <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:200,overflowY:"auto"}}>
                            {DIRECTORS.map(function(d){
                              var sel=lensId===d.id;
                              return <div key={d.id} onClick={function(){if(!running)setLensId(d.id);}}
                                style={{display:"flex",alignItems:"center",gap:7,padding:"5px 9px",borderRadius:7,border:"1px solid "+(sel?d.color+"66":d.color+"22"),background:sel?d.color+"12":"#FFFFFF",cursor:running?"not-allowed":"pointer",transition:"all 0.1s"}}>
                                <div style={{width:14,height:14,borderRadius:"50%",background:sel?d.color:"#F1F5F9",flexShrink:0}}/>
                                <span style={{fontSize:10,fontWeight:sel?700:400,color:sel?d.color:"#64748B"}}>{d.icon} {d.label}</span>
                              </div>;
                            })}
                          </div>
                        </div>;
                      })}
                    </div>
                    {lensAId===lensBId&&<div style={{marginTop:8,fontSize:11,color:"#DC2626",fontWeight:600}}>⚠ Select two different directors for Dual Lens</div>}
                  </div>}
                </div>}
              </div>


              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                <div>
                  <div style={{fontSize:11,color:"#475569",marginBottom:4}}><span style={{fontWeight:600}}>Decision Signal</span> <span style={{fontSize:9,padding:"1px 6px",borderRadius:7,background:"#F3F4F6",color:"#9CA3AF"}}>OPTIONAL</span></div>
                  <textarea value={decisionSignal} onChange={function(e){setDecisionSignal(e.target.value);}} disabled={running} placeholder="e.g. Budget cycle closes 30 June..." style={{width:"100%",minHeight:44,background:"#FBFAFF",border:"1px solid #DDD6FE",borderRadius:8,padding:"7px 11px",color:"#334155",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                </div>
                <div>
                  <div style={{fontSize:11,color:"#475569",marginBottom:4}}><span style={{fontWeight:600}}>Operational Context</span> <span style={{fontSize:9,padding:"1px 6px",borderRadius:7,background:"#F3F4F6",color:"#9CA3AF"}}>OPTIONAL</span></div>
                  <textarea value={orgContext} onChange={function(e){setOrgContext(e.target.value);}} disabled={running} placeholder="Organisation type, size, current pressures..." style={{width:"100%",minHeight:44,background:"#F0F9FF",border:"1px solid #BAE6FD",borderRadius:8,padding:"7px 11px",color:"#334155",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
                <div>
                  <div style={{fontSize:11,color:"#475569",marginBottom:4}}><span style={{fontWeight:600}}>Constraints</span> <span style={{fontSize:9,color:"#9CA3AF"}}>one per line</span></div>
                  <textarea value={constraintsText} onChange={function(e){setConstraintsText(e.target.value);}} disabled={running} placeholder={"AUD $2M cap\nTimeline: Q3 2026"} style={{width:"100%",minHeight:52,background:"#FFF5F5",border:"1px solid #FECACA",borderRadius:8,padding:"7px 11px",color:"#334155",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                </div>
                <div>
                  <div style={{fontSize:11,color:"#475569",marginBottom:4}}><span style={{fontWeight:600}}>Evidence Links</span> <span style={{fontSize:9,color:"#9CA3AF"}}>one per line</span></div>
                  <textarea value={evidenceLinksText} onChange={function(e){setEvidenceLinksText(e.target.value);}} disabled={running} placeholder={"https://aihw.gov.au/..."} style={{width:"100%",minHeight:52,background:"#F0FDF4",border:"1px solid #BBF7D0",borderRadius:8,padding:"7px 11px",color:"#334155",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                </div>
              </div>


              {error&&<div style={{marginTop:10,padding:"9px 13px",borderRadius:8,background:"rgba(248,113,113,0.08)",border:"1px solid rgba(248,113,113,0.25)",color:"#DC2626",fontSize:12,lineHeight:1.6,marginBottom:10}}><span style={{fontWeight:700}}>Session issue: </span>{error}</div>}


              <div style={{display:"flex",justifyContent:"flex-end",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                {partialFailure&&!running&&<PartialFailureButton onSave={rescueSession}/>}
                {done&&<button onClick={reset} style={{padding:"9px 18px",borderRadius:8,border:"1px solid #E2E8F0",background:"#FFFFFF",color:"#64748B",fontSize:12,fontWeight:600}}>New Decision</button>}
                {advisoryDone&&<button onClick={resetAdvisory} style={{padding:"9px 18px",borderRadius:8,border:"1px solid #DDD6FE",background:"#F5F3FF",color:"#7C3AED",fontSize:12,fontWeight:600}}>New Briefing</button>}
                {modeFamily==="GOVERNANCE"&&<button onClick={runBoard} disabled={running||!decision.trim()} style={{padding:"9px 24px",borderRadius:8,border:"none",fontSize:13,fontWeight:600,background:(running||!decision.trim())?"#F1F5F9":"linear-gradient(135deg,#0EA5E9,#0369A1)",color:(running||!decision.trim())?"#94A3B8":"#FFFFFF",transition:"all 0.2s"}}>
                  {running?"Board in Session...":"Convene Board"}
                </button>}
                {modeFamily==="ADVISORY"&&<button onClick={runAdvisory} disabled={running||!decision.trim()||(advisoryMode==="DUAL_LENS"&&lensAId===lensBId)} style={{padding:"9px 24px",borderRadius:8,border:"none",fontSize:13,fontWeight:600,background:(running||!decision.trim())?"#F1F5F9":"linear-gradient(135deg,#7C3AED,#0891B2)",color:(running||!decision.trim())?"#94A3B8":"#FFFFFF",transition:"all 0.2s"}}>
                  {running?"Briefing in Progress...":"Run Advisory"}
                </button>}
              </div>
            </div>


            {hasStarted&&<div style={{animation:"fadeIn 0.4s ease"}}>
              {(chair||chairLoading)&&<div style={{marginBottom:18}}>
                <div style={{fontSize:10,letterSpacing:1.5,color:"#0369A1",textTransform:"uppercase",fontWeight:700,marginBottom:12,background:"#EFF6FF",padding:"4px 10px",borderRadius:8,display:"inline-block"}}>Decision Brief</div>
                {(function(){
                  var failedLabels=activeDirectorsRef.filter(function(d){var out=dirOutputs[d.id]||""; return out.length>0&&/^\[Director failed:/i.test(out.trim());}).map(function(d){return d.label;});
                  if(!failedLabels.length) return null;
                  return <div style={{marginBottom:8,padding:"9px 13px",borderRadius:9,background:"#FFF7ED",border:"1px solid #FED7AA",display:"flex",gap:8,alignItems:"flex-start"}}>
                    <span style={{fontSize:13,flexShrink:0}}>⚠</span>
                    <div><span style={{fontSize:11,fontWeight:700,color:"#92400E"}}>PARTIAL EVIDENCE BASE — </span><span style={{fontSize:11,color:"#92400E"}}>Decision Brief synthesised without: {failedLabels.join(", ")}.</span></div>
                  </div>;
                })()}
                {failedSynthesisStages.length>0&&<div style={{marginBottom:8,padding:"10px 13px",borderRadius:9,background:failedMandatorySynthesisStages.length>0?"#FEF2F2":"#FFFBEB",border:"1px solid "+(failedMandatorySynthesisStages.length>0?"#FECACA":"#FDE68A"),display:"flex",gap:8,alignItems:"flex-start"}}>
                  <span style={{fontSize:13,flexShrink:0}}>{failedMandatorySynthesisStages.length>0?"✕":"⚠"}</span>
                  <div>
                    <div style={{fontSize:11,fontWeight:700,color:failedMandatorySynthesisStages.length>0?"#B91C1C":"#92400E",marginBottom:2}}>{failedMandatorySynthesisStages.length>0?"INCOMPLETE REASONING CHAIN":"DEGRADED REASONING CHAIN"}</div>
                    <div style={{fontSize:11,color:failedMandatorySynthesisStages.length>0?"#B91C1C":"#92400E",lineHeight:1.55}}>
                      Chair artefact retained for audit but generated without: {failedSynthesisStages.map(function(stage){return synthesisStageLabels[stage]||stage;}).join(", ")}.
                      {failedMandatorySynthesisStages.length>0?" Mandatory synthesis failure means this is not a complete governance run.":""}
                    </div>
                  </div>
                </div>}
                {(function(){
                  var view=synthesisGovViews.chair||"governance";
                  var rec=synthesisBriefs.chair?synthesisBriefToGovernanceRecord(synthesisBriefs.chair):null;
                  return <Panel title="Decision Brief" icon="C" color="#0369A1" tooltip="Integrates tensions, conditions, uncertainties and adversarial challenge without selecting a preferred course of action. Decision authority remains with human governance leaders." content={view==="technical"?chair:""} loading={chairLoading} badge={chairPanelBadge} onExport={chair?function(){exportPanel("Chair_Decision",chairRef.current||chair,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {chair&&!chairLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.chair=v;return n;});}} hasContent={!!chair}/>}
                    {chair&&!chairLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                    {chair&&!chairLoading&&<ChairDialogue dialogueSystem={dialogueSystem} dialogueHistory={dialogueHistory} onDialogueHistory={setDialogueHistory}/>}
                  </Panel>;
                })()}
              </div>}


              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
              <div>
                <div style={{fontSize:10,letterSpacing:1.5,color:"#0369A1",textTransform:"uppercase",fontWeight:700,marginBottom:12,background:"#EFF6FF",padding:"4px 10px",borderRadius:8,display:"inline-flex",alignItems:"center",gap:8}}>
                  Board Directors <ModeBadge mode={analysisMode}/>
                  <span style={{fontSize:10,color:"#64748B",fontWeight:400,textTransform:"none",letterSpacing:0}}>{activeDirectorsRef.length}/{DIRECTORS.length}</span>
                </div>
                {DIRECTORS.map(function(dir){
                  var isActive=activeDirectorsRef.some(function(a){return a.id===dir.id;});
                  if(!isActive) return <OmittedDirectorCard key={dir.id} director={dir}/>;
                  var dirBrief=dirBriefsState[dir.id]||null;
                  var dirView=dirGovViews[dir.id]||"governance";
                  var dirRecord=dirBrief?directorBriefToGovernanceRecord(dirBrief):null;
                  return <DirectorCard key={dir.id} director={dir} output={dirOutputs[dir.id]} loading={dirLoading[dir.id]} expanded={expandedDirs[dir.id]}
                    onToggle={function(){setExpandedDirs(function(p){var n=Object.assign({},p);n[dir.id]=!p[dir.id];return n;});}}
                    confidence={dirConfidence[dir.id]}
                    onExport={dirOutputs[dir.id]?function(){exportDirector(dir,dirOutputs[dir.id],decisionId,decision,decisionSignal,orgContext,dirView,dirRecord);}:null}
                    govRecord={dirBrief?<GovernanceRecord record={dirRecord}/>:null}
                    govView={dirView}
                    setGovView={function(v){setDirGovViews(function(prev){var n=Object.assign({},prev);n[dir.id]=v;return n;});}}
                  />;
                })}
              </div>
              <div>
                <div style={{fontSize:10,letterSpacing:1.5,color:"#6D28D9",textTransform:"uppercase",fontWeight:700,marginBottom:12,background:"#EDE9FE",padding:"4px 10px",borderRadius:8,display:"inline-block"}}>Governance Synthesis</div>
                {(function(){
                  var view=synthesisGovViews.stress||"governance";
                  var rec=synthesisBriefs.stress?synthesisBriefToGovernanceRecord(synthesisBriefs.stress):null;
                  return <Panel title="Decision Stress Test" icon="S" color="#EF4444" tooltip="Worst-case failure cascade analysis. Tests the decision against adverse scenarios, second-order consequences, and irreversibility. Fragility Score 1–10 (10 = extremely fragile)." content={view==="technical"?stress:""} loading={stressLoading} badge={stressTestResult&&!stressTestResult.run&&done?<span style={{fontSize:9,padding:"2px 7px",borderRadius:8,background:"#F1F5F9",color:"#64748B",fontWeight:600}}>SKIPPED</span>:extractStatusBadge(stress,"stress")} onExport={stress?function(){exportPanel("Stress_Test",stressRef.current||stress,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {stressTestResult&&!stressTestResult.run&&done&&<div style={{fontSize:11,color:"#64748B",padding:"8px 0",fontStyle:"italic"}}>{stressTestResult.reason}</div>}
                    {stress&&!stressLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.stress=v;return n;});}} hasContent={!!stress}/>}
                    {stress&&!stressLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                  </Panel>;
                })()}
                {(function(){
                  var view=synthesisGovViews.probe||"governance";
                  var rec=synthesisBriefs.probe?synthesisBriefToGovernanceRecord(synthesisBriefs.probe):null;
                  return <Panel title="Adversarial Bias Probe" icon="P" color="#7C3AED" tooltip="Steelmans the strongest counter-argument and actively challenges the Board's reasoning. Identifies what was missed, whose perspective is absent, and where AI limitations are most visible." content={view==="technical"?probe:""} loading={probeLoading} badge={extractStatusBadge(probe,"probe")} onExport={probe?function(){exportPanel("Adversarial_Probe",probeRef.current||probe,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {probe&&!probeLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.probe=v;return n;});}} hasContent={!!probe}/>}
                    {probe&&!probeLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                  </Panel>;
                })()}
                {(function(){
                  var view=synthesisGovViews.reality||"governance";
                  var rec=synthesisBriefs.reality?synthesisBriefToGovernanceRecord(synthesisBriefs.reality):null;
                  return <Panel title="Reality Anchor" icon="A" color="#0369A1" tooltip="Grounds the analysis in operational reality — baseline conditions, implementation capability, reversibility, and accountability." content={view==="technical"?realityAnchor:""} loading={realityAnchorLoading} badge={extractStatusBadge(realityAnchor,"reality")} onExport={realityAnchor?function(){exportPanel("Reality_Anchor",realityAnchorRef.current||realityAnchor,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {realityAnchor&&!realityAnchorLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.reality=v;return n;});}} hasContent={!!realityAnchor}/>}
                    {realityAnchor&&!realityAnchorLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                  </Panel>;
                })()}
                {(function(){
                  var view=synthesisGovViews.meta||"governance";
                  var rec=synthesisBriefs.meta?synthesisBriefToGovernanceRecord(synthesisBriefs.meta):null;
                  return <Panel title="Cross-Domain Tension Analysis" icon="M" color="#7C3AED" tooltip="Synthesises all Director outputs into a cross-domain reasoning map. Surfaces conflicts, hidden assumptions, reasoning gaps, and unresolved tensions." content={view==="technical"?meta:""} loading={metaLoading} badge={extractStatusBadge(meta,"meta")} onExport={meta?function(){exportPanel("Cross-Domain_Tension_Analysis",metaRef.current||meta,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {meta&&!metaLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.meta=v;return n;});}} hasContent={!!meta}/>}
                    {meta&&!metaLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                  </Panel>;
                })()}
                {(function(){
                  var view=synthesisGovViews.epistemic||"governance";
                  var rec=synthesisBriefs.epistemic?synthesisBriefToGovernanceRecord(synthesisBriefs.epistemic):null;
                  return <Panel title="Epistemic Confidence Audit" icon="E" color="#DC2626" tooltip="Rates analytical confidence and flags overconfidence, systematic bias signals, and epistemic gaps." content={view==="technical"?epistemic:""} loading={epistemicLoading} badge={extractStatusBadge(epistemic,"epistemic")} onExport={epistemic?function(){exportPanel("Epistemic_Audit",epistemicRef.current||epistemic,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {epistemic&&!epistemicLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.epistemic=v;return n;});}} hasContent={!!epistemic}/>}
                    {epistemic&&!epistemicLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                  </Panel>;
                })()}
                {(function(){
                  var view=synthesisGovViews.surfacemap||"governance";
                  var rec=synthesisBriefs.surfacemap?synthesisBriefToGovernanceRecord(synthesisBriefs.surfacemap):null;
                  return <Panel title="Decision Surface Map" icon="⊕" color="#0891B2" tooltip="Maps the signal landscape across active Directors — convergence, conflict zones, trade-offs and fragility hotspots." content={view==="technical"?surfaceMap:""} loading={surfaceMapLoading} badge={extractStatusBadge(surfaceMap,"surfacemap")} onExport={surfaceMap?function(){exportPanel("Decision_Surface_Map",surfaceMapRef.current||surfaceMap,decisionId,decision,decisionSignal,orgContext,view,rec);}:null}>
                    {surfaceMap&&!surfaceMapLoading&&<GovToggle view={view} setView={function(v){setSynthesisGovViews(function(prev){var n=Object.assign({},prev);n.surfacemap=v;return n;});}} hasContent={!!surfaceMap}/>}
                    {surfaceMap&&!surfaceMapLoading&&view==="governance"&&<GovernanceRecord record={rec}/>}
                  </Panel>;
                })()}
                {done&&<div style={{marginTop:12,padding:"11px 15px",borderRadius:12,background:"#F0FDF4",border:"1px solid #BBF7D0",fontSize:11,color:"#065F46",lineHeight:1.6,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
                  <span>Audit Trail: {activeDirectorsRef.length} Directors ({analysisMode}) · Surface Map · Epistemic · META · Reality · Probe{stressTestResult&&stressTestResult.run?" · Stress Test":" · Stress Test (skipped)"} · Chair{comparator?" · Comparator":""} — {decisionId}</span>
                  <button onClick={function(){setTab("dashboard");}} style={{fontSize:11,padding:"5px 14px",borderRadius:9,border:"none",background:"linear-gradient(135deg,#0EA5E9,#0369A1)",color:"#FFFFFF",fontWeight:600,cursor:"pointer"}}>View Dashboard</button>
                </div>}
              </div>
              </div>
            </div>}


            {advisoryStarted&&<div style={{animation:"fadeIn 0.4s ease"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,padding:"10px 14px",borderRadius:10,background:"#F5F3FF",border:"1px solid #DDD6FE"}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:running?"#7C3AED":"#22C55E",animation:running?"pulse 1.2s infinite":"none"}}/>
                <span style={{fontSize:12,fontWeight:700,color:"#5B21B6"}}>{advisoryMode==="DIRECTOR_BRIEF"?"DIRECTOR BRIEF":"DUAL LENS BRIEF"}</span>
                <span style={{fontSize:11,color:"#7C3AED",marginLeft:4}}>Advisory Perspective — not a governance decision analysis</span>
              </div>
              <div style={{display:"grid",gridTemplateColumns:advisoryMode==="DUAL_LENS"?"1fr 1fr":"1fr",gap:18}}>
                {advisoryMode==="DIRECTOR_BRIEF"&&(function(){
                  var dir=DIRECTORS.find(function(d){return d.id===briefDirectorId;})||DIRECTORS[0];
                  return <DirectorCard key={dir.id} director={dir} output={dirOutputs[dir.id]} loading={dirLoading[dir.id]} expanded={expandedDirs[dir.id]}
                    onToggle={function(){setExpandedDirs(function(p){var n=Object.assign({},p);n[dir.id]=!p[dir.id];return n;});}}
                    onExport={dirOutputs[dir.id]?function(){exportDirector(dir,dirOutputs[dir.id],decisionId,decision,decisionSignal,orgContext); if(advisoryRequestRecords[dir.id]) downloadJson("PHDSS_"+decisionId+"_"+dir.id+"_request.json",advisoryRequestRecords[dir.id]);}:null}/>;
                })()}
                {advisoryMode==="DUAL_LENS"&&[lensAId,lensBId].map(function(lid){
                  var dir=DIRECTORS.find(function(d){return d.id===lid;}); if(!dir) return null;
                  return <DirectorCard key={dir.id} director={dir} output={dirOutputs[dir.id]} loading={dirLoading[dir.id]} expanded={expandedDirs[dir.id]}
                    onToggle={function(){setExpandedDirs(function(p){var n=Object.assign({},p);n[dir.id]=!p[dir.id];return n;});}}
                    onExport={dirOutputs[dir.id]?function(){exportDirector(dir,dirOutputs[dir.id],decisionId,decision,decisionSignal,orgContext);}:null}/>;
                })}
              </div>
              {advisoryMode==="DUAL_LENS"&&<div style={{marginTop:14}}>
                <Panel title="Lens Comparator" icon="⊗" color="#0891B2" content={lensComparator} loading={lensComparatorLoading}
                  onExport={lensComparator?function(){exportPanel("Lens_Comparator",lensComparator,decisionId,decision,decisionSignal,orgContext);}:null}/>
              </div>}
              {advisoryDone&&<div style={{marginTop:12,padding:"11px 15px",borderRadius:12,background:"#F5F3FF",border:"1px solid #DDD6FE",fontSize:11,color:"#5B21B6",lineHeight:1.7}}>
                <strong>Advisory only.</strong> For governance-grade analysis with a Decision Brief and full audit trail, switch to a Governance Run.
              </div>}
            </div>}


            {!hasStarted&&!advisoryStarted&&<div style={{textAlign:"center",padding:"60px 20px",animation:"fadeIn 0.5s ease"}}>
              <div style={{width:64,height:64,borderRadius:18,background:"linear-gradient(135deg,#EFF6FF,#DBEAFE)",border:"1px solid #BFDBFE",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 20px",fontSize:28,fontWeight:700,color:"#0369A1"}}>P</div>
              <div style={{fontSize:16,color:"#0F172A",marginBottom:8,fontWeight:700}}>Governance-Grade Decision Intelligence</div>
              <div style={{fontSize:13,color:"#64748B",maxWidth:520,margin:"0 auto 24px",lineHeight:1.8}}><strong>Governance Runs</strong>: CORE, FULL, or CHAIR SPECIFIED — full synthesis pipeline with a Chair Decision Brief. <strong>Advisory Runs</strong>: Director Brief or Dual Lens — fast domain briefings without governance modules.</div>
              <div style={{display:"flex",justifyContent:"center",flexWrap:"wrap",gap:8}}>
                {DIRECTORS.map(function(d){return <div key={d.id} style={{display:"flex",alignItems:"center",gap:6,padding:"5px 12px",borderRadius:20,background:"#FFFFFF",border:"1px solid #E2E8F0"}}><div style={{width:20,height:20,borderRadius:6,background:d.color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10}}><span style={{color:d.color}}>{d.icon}</span></div><span style={{fontSize:11,fontWeight:500,color:"#334155"}}>{d.label}</span></div>;})}
              </div>
            </div>}
          </div>
        }
      </div>
    </div>
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  if (!unlocked) return <ApiKeyGate onUnlock={() => setUnlocked(true)} />;
  return <PHDSS />;
}
