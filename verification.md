# Local speech recognition worker lifetime · #30454

Base `fedd270574a74561c032406d3582c12303c9ef40` and PR `eb069831373576a1939ced9d38fb24317677d7bf`. I ran the same deterministic workload once per definition per revision on Windows with Node.js 26.15.1 and Vitest. The clock is simulated.

### Two requests five minutes apart

The [replay fixture](./AsrIdleProof.test.ts) reads the real ASR, OCR and embedding definitions. It passes each timeout to the repository's ProcessHost test harness, which uses a memory child and an echo request. It sends one request at time zero, checks for exit at 60 seconds, sends a second request at five minutes and checks the new idle deadline.

| Definition | Revision | First child at 60 s | Total spawns through second request | Exit after last request |
| --- | --- | --- | --- | --- |
| ASR | Base | Exited | 2 | 60,000 ms |
| ASR | PR | Running | 1 | 600,000 ms |
| OCR | Both | Exited | 2 | 60,000 ms |
| Embedding | Both | Exited | 2 | 60,000 ms |

All six runs kept the last child alive until one millisecond before its deadline and observed exit at the deadline. ASR avoided one spawn for this workload. The longer idle interval can retain the recognizer in memory for nine extra minutes. These checks measure process reuse. They do not measure native load times, memory consumption or transcription latency.

Copy the fixture to `src/main/ai/localModel/runtime/__tests__/AsrIdleProof.test.ts` in each checkout and run the following command from the repository root.

```sh
node node_modules/vitest/vitest.mjs run src/main/ai/localModel/runtime/__tests__/AsrIdleProof.test.ts --silent=false
```

The fixture prints the observations. Only the ASR reuse assertion fails on the base. All three cases pass on the PR.

### Regression suites

With only the updated test on the base, the new ASR assertion received 60,000 ms and 86 tests passed. All 87 tests passed on the PR.

```sh
node node_modules/vitest/vitest.mjs run src/main/ai/localModel/runtime/__tests__/inferenceProcess.test.ts src/main/ai/localModel/runtime/__tests__/InferenceServiceBase.test.ts src/main/core/utilityProcess/__tests__/ProcessHost.lifecycle.test.ts src/main/core/utilityProcess/__tests__/ProcessHost.stream.test.ts src/main/core/utilityProcess/__tests__/defineUtilityProcess.test.ts --maxWorkers=2
```

The Node project type check, scoped oxlint and oxfmt, documentation links and structure checks passed. I used installed JS tooling without a native model or microphone.
