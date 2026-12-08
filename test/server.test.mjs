import test from "node:test";
import assert from "node:assert/strict";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

test("stdio handshake, discovery and key-free estimation", async()=>{
  const client=new Client({name:"integration-test",version:"1.0"});
  await client.connect(new StdioClientTransport({command:process.execPath,args:["dist/index.js"],env:{}}));
  try {
    const {tools}=await client.listTools();
    assert.deepEqual(tools.map(t=>t.name).sort(),["edit_video","estimate_cost","extend_video","generate_video","get_task"].map(s=>"happywan_"+s));
    const cost=await client.callTool({name:"happywan_estimate_cost",arguments:{resolution:"480p",output_seconds:8}});
    assert.equal(JSON.parse(cost.content[0].text).beatapi_usd,.2824);
    const invalid=await client.callTool({name:"happywan_generate_video",arguments:{prompt:"test",reference_audios:["https://example.org/audio.wav"]}});
    assert.equal(invalid.isError,true);
    assert.match(invalid.content[0].text,/Audio needs/);
    const missingVideo=await client.callTool({name:"happywan_edit_video",arguments:{prompt:"edit"}});
    assert.equal(missingVideo.isError,true);
  } finally { await client.close(); }
});
