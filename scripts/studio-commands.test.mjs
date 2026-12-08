import test from "node:test";
import assert from "node:assert/strict";
import { createStudioDocument, applyStudioCommands, restoreStudioVersion } from "../src/lib/studioCommands.js";
test("stable layer IDs and atomic edits", () => {
  const initial = createStudioDocument("project");
  const next = applyStudioCommands(initial, [{type:"add",id:"title",kind:"text"},{type:"text",id:"title",text:"Bonjour"},{type:"move",id:"title",x:20,y:30}],0);
  assert.equal(next.layers[0].text,"Bonjour");
  assert.equal(next.layers[0].x,20);
  assert.equal(initial.layers.length,0);
  assert.equal(next.revision,1);
  assert.throws(() => applyStudioCommands(next,[{type:"remove",id:"title"},{type:"remove",id:"missing"}],1));
  assert.equal(next.layers.length,1);
  assert.throws(() => applyStudioCommands(next,[{type:"remove",id:"title"}],0));
  assert.deepEqual(restoreStudioVersion(next,initial,1),{...initial,revision:2});
});
test("reject invalid properties and duplicate IDs", () => {
  const initial = createStudioDocument("project");
  const next = applyStudioCommands(initial,[{type:"add",id:"shape",kind:"shape"}],0);
  for (const command of [{type:"add",id:"shape",kind:"text"},{type:"opacity",id:"shape",opacity:2},{type:"move",id:"shape",x:Infinity,y:0},{type:"text",id:"shape",text:"x"}]) {
    assert.throws(() => applyStudioCommands(next,[command],1));
  }
});
