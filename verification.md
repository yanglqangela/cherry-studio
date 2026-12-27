# Unloaded model reporting after the native relay · #30504

I ran the same [comparison fixture](./ModelErrorProof.test.ts) on Windows with Node.js 26.15.1 and Vitest on base `f222d9a87d1788968d821a3c039a6e057ce32e52` and PR `10054a80168efdba1c1bf32f69f98f68cba6b85b`. It checks nativeOutcomeTerminal, classifyAiSdkFailure and shouldReportFailure using a synthetic error based on the public issue. No reports are sent.

### Reporting decisions

| Input | Eligible on base | Eligible on PR |
| --- | --- | --- |
| SDK API error with HTTP 404 | No | No |
| Native model-error with the same message and no status | Yes | No |
| Native model-error with an unknown message | Yes | Yes |
| Ordinary application error with the same unloaded-model message | Yes | Yes |
| TypeError carrying a model-error reason | Yes | Yes |

The relayed case changed from `application / unknown / execution_failed` to `provider / expected / model`. Both revisions retained the original message and the failed outcome. The replay also checks that the relay did not invent an HTTP status.

### Replay

Copy the fixture to `src/main/ai/agentSession/__tests__/ModelErrorProof.test.ts` on each revision, then run the following from the repository root.

```sh
node node_modules/vitest/vitest.mjs run src/main/ai/agentSession/__tests__/ModelErrorProof.test.ts --silent=false
```

The assertion for the second row failed on the base and passed on the PR. The harness starts at the typed SDK error and the native outcome, respectively. It does not start a Strata server, run a full Pi session or contact a reporting backend.

### Regression suites

```sh
node node_modules/vitest/vitest.mjs run src/main/ai/agentSession/__tests__/nativeSubmission.test.ts src/shared/utils/__tests__/errorCategory.test.ts src/main/ai/runtime/aiSdk/__tests__/failureFacts.test.ts src/main/ai/runtime/__tests__/errorReporting.test.ts src/shared/utils/__tests__/errorCategoryServiceTier.test.ts --maxWorkers=2
```

The initial regression run on the base had 559 passes and two failures. The shared classifier returned unknown and the native relay was eligible for application reporting. After adding single-quote coverage the PR passed all 562 tests. The Node and web type checks, scoped oxlint and oxfmt passed.
