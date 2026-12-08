import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { HappyWanClient, estimateCost, resolutions, ratios } from "./client.js";

const urls = (limit:number) => z.array(z.string().url().startsWith("https://")).min(1).max(limit);
const duration = z.number().int().min(4).max(45);
const common = {
  prompt:z.string().min(1).describe("Describe the scene. Cite inputs as Image 1, Video 1 or Audio 1."),
  resolution:z.enum(resolutions).optional(), generate_audio:z.boolean().optional(),
  seed:z.number().int().min(0).max(2147483647).optional(),
  reference_images:urls(50).optional(), reference_audios:urls(10).optional(),
  idempotency_key:z.string().min(1).max(255).optional().describe("Reuse for retries of the same logical submission.")
};
const editing = { ...common, reference_videos:urls(10), aspect_ratio:z.literal("adaptive").optional() };
const result = (data:unknown) => ({content:[{type:"text" as const,text:JSON.stringify(data)}]});
const writes = {readOnlyHint:false, destructiveHint:false, openWorldHint:true, idempotentHint:false};

export function createServer(client = new HappyWanClient()) {
  const server = new McpServer({name:"happywan-mcp",version:"1.0.0"});
  server.registerTool("happywan_generate_video", {description:"Submit a paid text, frame or reference video generation task.",
    annotations:writes, inputSchema:{...common,images:urls(2).optional(),reference_videos:urls(10).optional(),
      aspect_ratio:z.enum(ratios).optional(),duration:duration.optional(),task_type:z.enum(["auto","reference"]).optional()}
  }, async ({idempotency_key,...input})=>result(await client.submit(input,idempotency_key)));
  server.registerTool("happywan_edit_video",{description:"Edit a reference video at its original length. Billed on submission.",
    annotations:writes,inputSchema:{...editing,duration:z.literal(-1).optional()}
  },async ({idempotency_key,...input})=>result(await client.submit({...input,task_type:"edit"},idempotency_key)));
  server.registerTool("happywan_extend_video",{description:"Generate a paid continuation of a reference video.",
    annotations:writes,inputSchema:{...editing,duration}
  },async ({idempotency_key,...input})=>result(await client.submit({...input,task_type:"extend"},idempotency_key)));
  server.registerTool("happywan_get_task",{description:"Check an existing task or wait for a terminal result.",
    annotations:{readOnlyHint:true,openWorldHint:true},inputSchema:{task_id:z.string().min(1),wait_until_done:z.boolean().default(false)}
  },async ({task_id,wait_until_done})=>result(wait_until_done ? await client.waitForTask(task_id) : await client.getTask(task_id)));
  server.registerTool("happywan_estimate_cost",{description:"Estimate USD cost locally before submitting. Supply total reference video seconds.",
    annotations:{readOnlyHint:true,openWorldHint:false},inputSchema:{resolution:z.enum(resolutions),output_seconds:z.number().positive().max(45),
    reference_video_seconds:z.number().min(0).max(45).default(0)}
  },async ({resolution,output_seconds,reference_video_seconds})=>result(estimateCost(resolution,output_seconds,reference_video_seconds)));
  return server;
}
