# AiHubMix GPT-5.1 reasoning effort

[Cherry Studio #30471](https://github.com/CherryHQ/cherry-studio/pull/30471) · [Reported behavior](https://github.com/CherryHQ/cherry-studio/issues/30463)

**Baseline** `2a77244f2465e18f84bd674c1c987a8a400c84c5`  
**PR** `fb9bf1fa554974ad9bb2a146a2e8d6fb513a243f`

## Observed behavior

The AiHubMix adapter sends GPT-5.1 to `/v1/responses` even when the resolved endpoint is Chat Completions. Keeping the same endpoint, model and prompt, the fixed request contains the selected effort. The OpenAI Chat Completions control retained its original field and value.

| Provider and selection | Before | After |
| --- | --- | --- |
| AiHubMix High | `reasoning` absent | `reasoning.effort = "high"` |
| AiHubMix Off | `reasoning` absent | `reasoning.effort = "none"` |
| OpenAI High | `reasoning_effort = "high"` | Unchanged |
| OpenAI Off | `reasoning_effort = "none"` | Unchanged |

Each of the eight calls in this comparison generated one HTTP 200 from the loopback server and returned `Chat reply OK` to the caller. Success alone did not catch the missing field. Both AiHubMix assertions failed on the baseline and both OpenAI controls passed. All four passed on the PR.

### Before

![Captured request report on the baseline](before.png)

### After

![Captured request report on the PR](after.png)

The images render selected fields from the [baseline observations](before.json) and [PR observations](after.json) logged by the test. `hasReasoning: false` records a missing key. The JSON uses `null` as a display placeholder for an absent value.

## Verification paths

1. The two regression cases in the PR use `captureWithFetch` with **only a Chat Completions URL** on the provider. They exercise endpoint resolution, option construction and the real AiHubMix / OpenAI SDK serializer. Both failed on the baseline and passed on this head. The outgoing URL stayed `https://aihubmix.com/v1/responses` in the intercepted requests.
2. The [replay fixture](aihubmixChatOnly.aimock.integration.test.ts) seeds the test database with each provider and an explicit Chat Completions hint on the model. It overrides both preset URLs to keep them local and restricts fetch to the two loopback origins used by the recorder and mock server. It calls `AiService.generateText`, checks the recorded path and request fields, and verifies the returned text. The external provider response is simulated.

The comparison covers main-process request construction on Windows x64 with Node 26 and `CHERRY_RELEASE_JS_ONLY=true`. It does not verify desktop settings persistence, the reporter's stored configuration or authenticated provider behavior.

## Replay

Use a disposable checkout with the workspace dependencies and JS packages built. Copy the linked test file to `src/main/ai/runtime/aiSdk/params/__tests__/aihubmixChatOnly.aimock.integration.test.ts`. Set `CHERRY_RELEASE_JS_ONLY=true`. Run this command on each revision to compare the same four observations.

```sh
pnpm exec vitest run src/main/ai/runtime/aiSdk/params/__tests__/aihubmixChatOnly.aimock.integration.test.ts --maxWorkers=2 --reporter=verbose
```

Run the combined checks on the PR head. The three in-tree suites passed 137 tests. Including the four additional service cases, **141 tests across 4 files passed**. The Node type check passed with the fixture present.

```sh
pnpm exec vitest run src/main/ai/provider/custom/__tests__/boundary/aihubmix.chatReasoning.test.ts src/main/ai/provider/__tests__/endpoint.test.ts src/main/ai/utils/__tests__/options.test.ts src/main/ai/runtime/aiSdk/params/__tests__/aihubmixChatOnly.aimock.integration.test.ts --maxWorkers=2 --reporter=verbose
pnpm typecheck:node
```

To reproduce the two serializer failures, copy the PR version of the boundary test into a disposable baseline checkout and run that test file only.
