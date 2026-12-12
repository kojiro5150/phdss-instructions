import assert from "node:assert/strict";
import { resolveBuildCommit } from "../scripts/build-with-provenance.mjs";
import { instructionSourceCommit, instructionSourceUrl, INSTRUCTION_FILES } from "../src/runtime/instruction-loader.js";

const A = "a".repeat(40);
const B = "b".repeat(40);
const git = (sha, status = "") => (command, argument) => {
  if (command === "rev-parse" && argument === "HEAD") return sha;
  if (command === "status" && argument === "--porcelain") return status;
  throw new Error("Unexpected git command");
};

assert.equal(resolveBuildCommit(git(A), undefined), A);
assert.equal(resolveBuildCommit(git(A), A), A);
assert.throws(() => resolveBuildCommit(git(A), B), /differs from checked-out HEAD/);
assert.throws(() => resolveBuildCommit(git("short"), undefined), /full 40-character SHA/);
assert.throws(() => resolveBuildCommit(git(A, " M App_FINAL.jsx"), undefined), /not clean/);
assert.throws(() => resolveBuildCommit(() => { throw new Error("git unavailable"); }, undefined), /git unavailable/);
// E02: build identity and immutable instruction identities are distinct.
const expectedD3="4ef27e91546aad3dd52db27e186233011c6f9230";
assert.equal(Object.keys(INSTRUCTION_FILES).length,21);
for(const key of Object.keys(INSTRUCTION_FILES)){
  const expected=key==="lived"?"94c5851146d849957af9610935a85f674c6ab05d":(key==="surfacemap"||key==="probe")?expectedD3:key==="comparator"?"494152c8aebf0dc361ad5bdb357669110c5cc350":"22b662999e01462fc4008446885a38df2cf735ad";
  assert.equal(instructionSourceCommit(key),expected);
  assert.notEqual(instructionSourceCommit(key),A);
  assert.equal(instructionSourceUrl(key),"https://cdn.jsdelivr.net/gh/kojiro5150/phdss-instructions@"+expected+"/"+INSTRUCTION_FILES[key]);
}
console.log("Deployment provenance build checks passed.");
