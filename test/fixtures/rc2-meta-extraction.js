// Newly invented examples; historical dashboard fixtures remain unchanged.
export const metaSections=[["Cross-Domain Conflicts","Conflict",4],["Hidden Assumptions","Assumption",4],["Reasoning Gaps","Gap",4],["Unresolved Tensions","Tension",5]];
export const namedMetaFixture=metaSections.map(([heading,prefix,count])=>"**"+heading+"**\n"+Array.from({length:count},(_,i)=>"**"+prefix+" "+(i+1)+" — Invented "+prefix.toLowerCase()+" "+(i+1)+"**\nAn invented explanatory paragraph for "+prefix+" "+(i+1)+".\n- Supporting detail "+(i+1)).join("\n")).join("\n")+"\n**Integration Signal**: MEDIUM";
