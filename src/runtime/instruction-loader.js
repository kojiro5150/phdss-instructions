// Experimental v2 negative-scope retest: only lived.md uses the v2 candidate.
// INSTRUCTION_COMMIT identifies the Lived Experience advisory instruction in sidecars.
export const INSTRUCTION_COMMIT = "94c5851146d849957af9610935a85f674c6ab05d";
export const BASELINE_INSTRUCTION_COMMIT = "22b662999e01462fc4008446885a38df2cf735ad";
// E02: only the Surface Map and Probe use this dedicated immutable source.
export const D3_SYNTHESIS_INSTRUCTION_COMMIT = "4ef27e91546aad3dd52db27e186233011c6f9230";
// R04: dedicated immutable Comparator epistemic-preservation instruction.
export const COMPARATOR_INSTRUCTION_COMMIT = "494152c8aebf0dc361ad5bdb357669110c5cc350";
export const GITHUB_BASE = "https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+BASELINE_INSTRUCTION_COMMIT+"/";
export const LIVED_GITHUB_BASE = "https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+INSTRUCTION_COMMIT+"/";

export const INSTRUCTION_FILES = Object.freeze({
  systems:        "systems.md",
  economics:      "economics.md",
  behaviour:      "behaviour.md",
  policy:         "policy.md",
  equity:         "equity.md",
  lived:          "lived.md",
  digital:        "digital.md",
  ethics:         "ethics.md",
  sovereignty:    "sovereignty.md",
  safety:         "safety.md",
  physics:        "physics.md",
  measurement:    "measurement.md",
  innovation:     "innovation.md",
  surfacemap:     "surfacemap.md",
  epistemic:      "epistemic.md",
  meta:           "meta.md",
  reality:        "reality.md",
  probe:          "probe.md",
  stress:         "stress.md",
  chair:          "chair.md",
  comparator:     "comparator.md",
});

function runtimeFetch(fetchImpl) {
  if (fetchImpl) return fetchImpl;
  if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") {
    return globalThis.fetch.bind(globalThis);
  }
  throw new Error("fetch is unavailable");
}

export function instructionSourceCommit(key) {
  if (!Object.prototype.hasOwnProperty.call(INSTRUCTION_FILES,key)) throw new Error("unknown instruction key: "+key);
  if(key==="lived") return INSTRUCTION_COMMIT;
  if(key==="surfacemap"||key==="probe") return D3_SYNTHESIS_INSTRUCTION_COMMIT;
  if(key==="comparator") return COMPARATOR_INSTRUCTION_COMMIT;
  return BASELINE_INSTRUCTION_COMMIT;
}

export function instructionSourceUrl(key) {
  return "https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+instructionSourceCommit(key)+"/"+INSTRUCTION_FILES[key];
}

export async function fetchInstructionFile(key, fetchImpl) {
  var url = instructionSourceUrl(key);
  try {
    var res = await runtimeFetch(fetchImpl)(url);
    if (!res.ok) return null;
    var text = await res.text();
    return text && text.trim() ? text.trim() : null;
  } catch(e) { return null; }
}

export async function loadAllInstructions(onProgress, fetchImpl) {
  var keys = Object.keys(INSTRUCTION_FILES);
  var loaded = {};
  var sources = {};
  var failed = [];
  await Promise.all(keys.map(async function(key) {
    var content = await fetchInstructionFile(key, fetchImpl);
    if (content) {
      loaded[key] = content;
      // Capture the exact immutable commit and URL used by this fetch route.
      sources[key]={file:INSTRUCTION_FILES[key],commit:instructionSourceCommit(key),url:instructionSourceUrl(key)};
    }
    else { failed.push(key); }
    if (onProgress) onProgress(Object.keys(loaded).length + failed.length, keys.length);
  }));
  return { loaded, failed, sources };
}
