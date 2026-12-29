# Subagent model lookup verification for #30836

Windows x64, Node.js 26.15.1, pnpm 12.6.0, Vitest 5.1.2. Baseline dbec73d355cc04022812ba147032392ece603e88.

## What changed

The Pi Durable desktop host includes the gateway address and its provider ID in the lookup names. The matcher accepts a copied gateway address or the exact suggestion printed by resolveModel. It keeps provider-qualified names, raw IDs, unique IDs and runtime keys available. Model filtering, ambiguity handling, persisted child keys, root keys, the launch contract and the decision package are unchanged.

## Reproduction

The issue describes calling subagent with opencode:deepseek-v4.1-flash. Using the actual matcher with two providers sharing deepseek-v4.1-flash showed that the baseline treated the gateway ID as partial and ignored opencode / deepseek-v4.1-flash. With the patch, both strings selected only opencode as an exact match. A shortened gateway query remained partial, a bare ID matched both providers, and the original opencode/opencode:deepseek-v4.1-flash key remained exact.

A separate isolated Vitest 5.1.2 run paired the new matcher tests with each production revision. Two of the 14 tests failed on the baseline. The namespaced gateway ID returned exact=false and the retry suggestion returned no match. All 14 tests passed with the patch.

## Scope and limits

The correction makes the displayed suggestion retryable without changing its spelling. It deliberately retains internal runtime keys and does not rewrite existing task history. PR #30850 proposes a different solution that changes binding keys. These approaches should be evaluated as alternatives. The evidence uses local fixtures and scripted model data. No live provider or packaged Electron session was exercised.

## Host and consumer checks

On Windows with CHERRY_RELEASE_JS_ONLY=true, run the following from the repository root with its pinned Pi SDK and workspace patches applied and the agent runtimes built.

    node node_modules/vitest/vitest.mjs run --testTimeout=90000 --hookTimeout=90000 --maxWorkers=4 src/main/ai/runtime/piDurable/piBehaviorHost.test.ts src/main/ai/runtime/piDurable/piSubagentModelMatch.test.ts src/main/ai/runtime/piDurable/DurableBackend.subagentPrompt.test.ts src/main/ai/runtime/piDurable/gatewayModelBinding.test.ts packages/agent-runtime-pi-durable/tests/core/subagents/subagentDecisions.test.ts src/preload/__tests__/ipc.test.ts

All 112 tests passed in six files, including provider disambiguation and configuring the matching child. Earlier attempts with a stale SDK copy, a missing workspace patch and a timed out gateway test were discarded. The final run used the local 1.12.0 SDK with the repository patches and the timeouts above.

## Tested revision

Signed PR head `4014352c26f73e2cb1253e4a2b0ea0e827b6a041`, tree `91f63b53c3987a995bde0d01bf90a301363e7cc3`. The fork branch is based on `44a72c26`. The tests ran on the change integrated into upstream `dbec73d3`, using a separate checkout with local dependency copies. The changed source and test files were compared to the merge tree of this signed commit. Oxfmt, Oxlint and the Git whitespace check passed for the changed code. No packaged desktop screenshots or video were captured.
