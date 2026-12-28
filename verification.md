# Native model quota diagnostics

Issue #30627 reproduced a 403 quota rejection in the Pi Durable path. Current main already recognizes the Chinese quota message in the shared classifier. The remaining mismatch was the main process reporting decision.

## Setup

- Baseline 37bdc06bcef6cf0938d158ed7d3360939e5674c2
- Candidate 40222eec0ab98ae4031fb13bd71fa1de241835ac
- Windows x64, Node 26.15.1, pnpm 12.6.0. Used the frozen lockfile, built workspace packages with pnpm run postinstall and set CHERRY_RELEASE_JS_ONLY=true for tests. The unrelated native terminal helper requires Visual Studio C++ build tools.
- The input is a synthetic 403 JSON error containing 用户额度不足, passed through nativeOutcomeTerminal with model_error and model-error. No live account, network request or real request ID is needed.

## Replay and fault evidence

Run the following with the candidate test file on each revision. On the baseline, apply just the test diff from the candidate.

```sh
pnpm test:main src/main/ai/agentSession/__tests__/nativeSubmission.test.ts
```

- Baseline with the new tests ran 17 cases. Both quota cases received application / unknown / execution_failed and failed at the provider facts assertion. The other 15 passed.
- Candidate returned provider / expected / quota for both, preserved the message and failed outcome, and made shouldReportFailure return false. An untagged Error with the same message still reports.
- Removing the 403 condition from the quota branch caused the local quota settings control to fail (1 failed, 16 passed). Dropping the category condition instead caused the bare 403 control to fail (1 failed, 16 passed). Restored both checks before the final runs.

## Final runs

```sh
pnpm test:main src/main/ai/agentSession/__tests__/nativeSubmission.test.ts src/main/ai/runtime/aiSdk/__tests__/failureFacts.test.ts src/main/ai/utils/__tests__/serializeError.test.ts src/main/ai/runtime/__tests__/errorReporting.test.ts
pnpm exec vitest run src/shared/utils/__tests__/errorCategory.test.ts src/renderer/utils/__tests__/errorClassifier.test.ts
pnpm exec oxfmt --check src/main/ai/runtime/aiSdk/failureFacts.ts src/main/ai/agentSession/__tests__/nativeSubmission.test.ts
pnpm exec oxlint src/main/ai/runtime/aiSdk/failureFacts.ts src/main/ai/agentSession/__tests__/nativeSubmission.test.ts
git diff --check HEAD^ HEAD
```

The first command passed all 93 tests in 4 files, the second passed all 790 tests in 2 files. Formatting, lint and the whitespace check passed. The scope and affected-docs checks pointed to the existing AI, architecture and logging references. The provider failure policy remains the same.

These are local classifier, serialization, native adapter and renderer regression checks. They do not exercise a live model, a packaged app or the full CI suite. No rendering, retry, prompt or model selection behavior changed.
