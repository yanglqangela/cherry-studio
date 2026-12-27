# Unloaded model reporting after the native relay · #30504

I ran the same [comparison fixture](./ModelErrorProof.test.ts) on Windows with Node.js 26.15.1 and Vitest on the initial PR revision `10054a80168efdba1c1bf32f69f98f68cba6b85b` and PR `f2ca43e95a17e41fb0b7d698376a6f4ea0cf9f77`. It checks the repository’s actual Pi Durable submissionState conversion, nativeOutcomeTerminal, classifyAiSdkFailure and shouldReportFailure using a synthetic error based on the public issue. No reports are sent.

### Reporting decisions

| Input | Eligible on initial PR | Eligible on PR |
| --- | --- | --- |
| SDK API error with HTTP 404 | No | No |
| Unanswered submission with `model_error` and no HTTP status | Yes | No |
| Assistant message with `stopReason: error` mapped to `model-error` | No | No |
| Native model-error with an unknown message | Yes | Yes |
| Ordinary application error with the same unloaded-model message | Yes | Yes |
| TypeError carrying a model-error reason | Yes | Yes |

The unanswered submission changed from `application / unknown / execution_failed` to `provider / expected / model`. Both revisions retained the original message and the failed outcome. The replay also checks that the relay did not invent an HTTP status.

### Replay

Copy the fixture to `src/main/ai/agentSession/__tests__/ModelErrorProof.test.ts` on each revision, then run the following from the repository root.

```sh
node node_modules/vitest/vitest.mjs run src/main/ai/agentSession/__tests__/ModelErrorProof.test.ts --silent=false
```

The assertion for the second row failed on the base and passed on the PR. The harness supplies a typed SDK error, a submission record and an assistant entry to exercise both native paths. I checked the installed Pi Durable 1.7.0 generation handler to confirm the unanswered submission shape. It does not start a Strata server, run a full Pi session or contact a reporting backend.

### Regression suites

```sh
node node_modules/vitest/vitest.mjs run src/main/ai/agentSession/__tests__/nativeSubmission.test.ts src/shared/utils/__tests__/errorCategory.test.ts src/main/ai/runtime/aiSdk/__tests__/failureFacts.test.ts src/main/ai/runtime/__tests__/errorReporting.test.ts src/shared/utils/__tests__/errorCategoryServiceTier.test.ts --maxWorkers=2
```

On the original base `f222d9a87d1788968d821a3c039a6e057ce32e52`, the two initial regression assertions failed. On the first PR revision, the new unanswered submission check still failed while 563 tests passed. On the new head all 564 tests passed. Scoped oxlint, oxfmt and Node type checking passed. The web type check passed on the unchanged shared code in the first revision.

A separate attempt to run the full desktop connection's provider-failure test stopped during setup because the Windows native terminal-scope component could not build. The replay exercises the submission mapping directly and does not require that component.
