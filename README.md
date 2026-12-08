# HappyWan MCP

Connect directly to [BeatAPI’s hosted Streamable HTTP MCP](https://beatapi.io/mcp) to create HappyWan videos from an AI client. For five HappyWan-specific tools, including an offline cost estimator, run the TypeScript stdio server in this repo.

## Related Projects

[Python & Node SDK](https://github.com/erickkkyt/happywan-api-sdk) · [n8n node](https://github.com/erickkkyt/n8n-nodes-happywan) · [ComfyUI nodes](https://github.com/erickkkyt/comfyui-happywan) · [Prompt repository](https://github.com/BeatAPI/awesome-happywan-prompts) · [HappyWan API](https://beatapi.io/happywan-api) · [Video gallery](https://beatapi.io/happywan-prompts) · [Hosted MCP](https://beatapi.io/mcp)

## Connect the hosted server

Create a [BeatAPI key](https://beatapi.io/dashboard/apikeys). Supply it through the client’s private environment. For a first connection, ask the agent to discover the HappyWan schema before submitting a paid job. The hosted service exposes BeatAPI’s general discovery and execution tools. The five names below belong to this local server. [Hosted tools and authentication](https://docs.beatapi.io/integrations/mcp) · [Agent skill](https://beatapi.io/skill.md)

**Claude Code** — use this project `.mcp.json` with `BEATAPI_API_KEY` set in the shell that launches Claude.

```json
{"mcpServers":{"beatapi":{"type":"http","url":"https://beatapi.io/mcp","headers":{"Authorization":"Bearer ${BEATAPI_API_KEY}"}}}}
```

**Cursor** — add to `.cursor/mcp.json` and expose the variable to the Cursor process.

```json
{"mcpServers":{"beatapi":{"url":"https://beatapi.io/mcp","headers":{"Authorization":"Bearer ${env:BEATAPI_API_KEY}"}}}}
```

**Codex** — add to `~/.codex/config.toml`.

```toml
[mcp_servers.beatapi]
url = "https://beatapi.io/mcp"
bearer_token_env_var = "BEATAPI_API_KEY"
```

**Claude Desktop** — for a desktop setup that supports custom headers, use the hosted URL and the `Authorization` header above. For a stdio-only configuration, the following local bridge needs Node 22 and an `AUTH_HEADER` environment variable available to its process with the value `Bearer <your BeatAPI key>`.

```json
{"mcpServers":{"beatapi":{"command":"npx","args":["-y","mcp-remote","https://beatapi.io/mcp","--transport","http-only","--header","Authorization:${AUTH_HEADER}"]}}}
```

## Run the local tools

```sh
git clone https://github.com/erickkkyt/happywan-mcp
cd happywan-mcp
npm ci && npm test
node dist/index.js
```

The process waits for MCP messages on stdin. In a client stdio configuration, use `command: node` and supply the absolute path to `dist/index.js` as the first argument. Pass `BEATAPI_API_KEY` to that process for remote operations.

```sh
docker build -t happywan-mcp .
docker run --rm -i -e BEATAPI_API_KEY happywan-mcp
```

| Local tool | Inputs | Result |
| --- | --- | --- |
| `happywan_generate_video` | Prompt, optional frames or references, 4–45s, resolution, aspect ratio, audio, seed | Paid submission returning a task ID |
| `happywan_edit_video` | Prompt and reference video(s), native aspect, omit duration or use −1 | Edited video task ID |
| `happywan_extend_video` | Prompt, reference video(s), new segment duration 4–45s | Continuation task ID |
| `happywan_get_task` | Task ID, optional `wait_until_done` | Status or terminal result, including media URL |
| `happywan_estimate_cost` | Resolution, output seconds and total reference video seconds | Local USD estimate, list price and savings |

For example, call the estimator with `{"resolution":"720p","output_seconds":8,"reference_video_seconds":3.2}` to get $0.8472 before using a key. Pass a stable `idempotency_key` when retrying a submission. A polling timeout can be resumed using the original task ID. The default polling budget is 30 minutes.

## Prices

| Provider / regular USD per second | 480p | 720p | 1080p |
| --- | ---: | ---: | ---: |
| BeatAPI | $0.0353 | $0.0706 | $0.1412 |
| Alibaba Cloud international (Singapore) | $0.05 | $0.10 | $0.20 |
| Alibaba Cloud Model Studio Global USD | $0.0413 | $0.0825 | $0.1650 |
| fal.ai | $0.05 | $0.10 | $0.20 |
| WaveSpeedAI | $0.05 | $0.10 | $0.20 |
| Atlas Cloud | $0.05 | $0.10 | $0.20 |
| OpenRouter, before any funding fee | $0.05 | $0.10 | $0.20 |

BeatAPI describes its standard schedule as a permanent discount relative to the Singapore list. On December 8, 2026 the difference was 29.4%. An eight-second text-only job costs $0.2824, $0.5648 or $1.1296. An eight-second 720p output guided by 3.2 seconds of video costs (8 + 4) × $0.0706 = **$0.8472**. Round the output and the combined video-reference duration up separately. Reference images and audio add no seconds. The table excludes temporary launch offers and funding fees. [Gateway prices](https://api.beatapi.io/v1/pricing) · [Dated provider comparison and sources](https://beatapi.io/blog/happywan-api-pricing)

## FAQ

**Which model ID should I send?** Use `happywan`. Alibaba's release name is HappyWan. “Happy-Wan” and “HappyWan 1.0” are search variants. “Wan 4.0” is a community nickname. Black Falcon was the anonymous Arena label.

**How do I refer to media?** Use `Image 1`, `Video 1` and `Audio 1` in the prompt (or 图1, 视频1, 音频1). Send first and last frames in `images`, or send references in separate arrays. Up to 50 images, 10 videos and 10 audio clips are accepted. Audio references need a reference image or video. Videos must be public HTTPS MP4/MOV, 2–45 seconds each, 45 seconds combined. Audio uses public HTTPS WAV/MP3, 2–45 seconds each, at most 15 MB each and 45 seconds combined. For local assets upload a multipart `file` to `POST /v1/files` and use `data.url`. [HappyWan REST contract](https://docs.beatapi.io/api-reference/video-api/happywan)

**What does an extension return?** The new segment. An edit keeps the source length. Both use the source aspect ratio. Download the resulting media URL while it is available. [Model comparison](https://beatapi.io/blog/happywan-vs-seedance-2-5)

## Packaging

The Dockerfile runs the stdio server as the non-root Node user. The repo includes a Smithery stdio launch configuration, Glama maintainer metadata and an MCP Registry manifest for the scoped npm package. Directory review and npm publication are separate release steps. Build and run from source using the commands above.
