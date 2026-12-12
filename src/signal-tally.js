// Single source of truth for Director signal extraction and the Board's
// dominant signal (L-18). Every synthesis stage that is told the dominant
// signal or the signal counts must take them from tallyDirectorSignals so that
// no two stages in one run can be given different values.

const SIGNAL_PATTERN = /\*\*Recommendation Signal\*\*:?[^A-Z]*(PROCEED|CAUTION|HALT)/;
// NOT APPLICABLE is counted only when no signal is present in any letter case,
// matching the pre-L-18 Surface Map tally exactly.
const SIGNAL_PATTERN_ANY_CASE = /\*\*Recommendation Signal\*\*:?[^A-Z]*(PROCEED|CAUTION|HALT)/i;

export function extractDirectorSignal(output) {
  const match = String(output || "").match(SIGNAL_PATTERN);
  return match ? match[1] : null;
}

// D3: descriptive aggregate, not a recommendation or a vote.
// Zero valid signals is distinct from a positive tie. NOT APPLICABLE and
// undefined are separately tracked but are not valid signals.
export function dominantSignalFromCounts(proceed, caution, halt) {
  const counts = [proceed, caution, halt];
  if (!counts.every(count => Number.isSafeInteger(count) && count >= 0)) return "UNKNOWN";
  const max = Math.max(...counts);
  if (max === 0) return "UNKNOWN";
  if (counts.filter(count => count === max).length > 1) return "MIXED";
  return ["PROCEED", "CAUTION", "HALT"][counts.indexOf(max)];
}

export function tallyDirectorSignals(results) {
  let proceed = 0, caution = 0, halt = 0, notApplicable = 0;
  (results || []).forEach(function (r) {
    const output = r && r.output;
    const signal = extractDirectorSignal(output);
    if (signal === "PROCEED") proceed++;
    else if (signal === "CAUTION") caution++;
    else if (signal === "HALT") halt++;
    else if (/NOT APPLICABLE/i.test(String(output || "")) && !SIGNAL_PATTERN_ANY_CASE.test(String(output || ""))) notApplicable++;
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
