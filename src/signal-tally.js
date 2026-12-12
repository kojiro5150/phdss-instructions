// Single source of truth for Director signal extraction and the Board's
// dominant signal (L-18). Every synthesis stage that is told the dominant
// signal or the signal counts must take them from tallyDirectorSignals so that
// no two stages in one run can be given different values.

// Keep the case-sensitive explicit signal contract used by the authoritative
// tally. L-20's separate stress-trigger extraction is not changed by E03.
// A signal must be a standalone leading value in its named field.
const EXPLICIT_SIGNAL = /\*\*Recommendation Signal\*\*[\t ]*:?[ \t]*(?:\r?\n[ \t]*)?\[?\*{0,2}(PROCEED|CAUTION|HALT)\b(?=[ \t]*\*{0,2}\]?(?:[ \t]*(?:[—–:;,.-]|$)|[ \t]*\r?\n))/gm;
const EXPLICIT_SIGNAL_ANY_CASE = new RegExp(EXPLICIT_SIGNAL.source,"gim");
const EXPLICIT_NOT_APPLICABLE = /(?:^\s*NOT APPLICABLE\b|\*\*Recommendation Signal\*\*[\t ]*:?[ \t]*(?:\r?\n[ \t]*)?\[?\*{0,2}NOT APPLICABLE\b)/i;

export function classifyDirectorSignal(output) {
  const text=String(output||"");
  if (/^\s*\[Director failed:/i.test(text)) return "FAILED";
  const signals=[...new Set(Array.from(text.matchAll(EXPLICIT_SIGNAL),m=>m[1]))];
  if (signals.length===1) return signals[0];
  if (signals.length>1 || EXPLICIT_NOT_APPLICABLE.test(text) && Array.from(text.matchAll(EXPLICIT_SIGNAL_ANY_CASE)).length) return "UNDEFINED";
  return EXPLICIT_NOT_APPLICABLE.test(text) ? "NOT APPLICABLE" : "UNDEFINED";
}

export function extractDirectorSignal(output) {
  const state=classifyDirectorSignal(output);
  return ["PROCEED","CAUTION","HALT"].includes(state) ? state : null;
}

// D3: descriptive aggregate, not a recommendation or a vote.
// Zero valid signals is distinct from a positive tie. NOT APPLICABLE and
// undefined are separately tracked but are not valid signals.
export function dominantSignalFromCounts(proceed, caution, halt) {
  const counts = [proceed, caution, halt];
  if (!counts.every(count => Number.isSafeInteger(count) && count >= 0)) throw new RangeError("Signal counts must be nonnegative safe integers");
  const max = Math.max(...counts);
  if (max === 0) return "UNKNOWN";
  if (counts.filter(count => count === max).length > 1) return "MIXED";
  return ["PROCEED", "CAUTION", "HALT"][counts.indexOf(max)];
}

export function tallyDirectorSignals(results) {
  let proceed = 0, caution = 0, halt = 0, notApplicable = 0;
  (results || []).forEach(function (r) {
    const output = r && r.output;
    const signal = classifyDirectorSignal(output);
    if (signal === "PROCEED") proceed++;
    else if (signal === "CAUTION") caution++;
    else if (signal === "HALT") halt++;
    else if (signal === "NOT APPLICABLE") notApplicable++;
  });
  const total = (results || []).length;
  return Object.freeze({
    proceed,
    caution,
    halt,
    notApplicable,
    undefinedCount: total - proceed - caution - halt - notApplicable,
    total,
    dominant: dominantSignalFromCounts(proceed, caution, halt),
  });
}
