# Streaming shortcut hints in Chinese on macOS

Regression check for [CherryHQ/cherry-studio#29919](https://github.com/CherryHQ/cherry-studio/issues/29919).

| Same inputs on both revisions | Value |
|---|---|
| Component | AgentComposer, streaming, queue mode |
| Locale | zh-CN catalog, default Send and Steer shortcuts |
| Environment | Windows, Node 26, Vitest renderer project with the macOS platform mocked |

### Before · `2f277d4644a07a02d91cab220b42344a8515d592`

![Before, output contains Return and Command Return](./before.png)

### After · `fab29063f59d9c7d5d0c90b7569c3fdc00767929`

![After, output contains the Return glyph in both shortcuts](./after.png)

The images render the exact text passed to the composer surface by the test. The harness mocks the surface and interpolates the two shortcut values into the repository's Chinese locale string. These captures verify the text only. Layout, fonts, and keyboard handling on a physical Mac were outside this test.

### Replay the component check

Use a clean checkout with the project's dependencies installed for each revision. Save the adjacent [fixture.cjs](./fixture.cjs) outside the checkout and run it from the repository root. It makes a temporary copy of the existing test suite with one focused case and refuses to overwrite a file.

```sh
node ../fixture.cjs
node node_modules/vitest/vitest.mjs run src/renderer/components/composer/variants/__tests__/AgentComposerHintProof.test.tsx -t 'checks the Chinese macOS streaming hint' --maxWorkers=1 --silent=false
```

Read the `OBSERVED` line and remove the temporary `AgentComposerHintProof.test.tsx` after each run. On the base revision the assertion failed with `智能体运行中 — Return 排队发送，⌘Return 立即引导`. The updated component produced `智能体运行中 — ↩︎ 排队发送，⌘↩︎ 立即引导` and passed the check. The glyph uses the text presentation selector used by QuickPanel.

### Regression suite and static checks

The new input regression first failed on the base implementation at the Chinese Return label. With the fix, all 282 tests across the three existing suites passed, including the new check for Simplified and Traditional Chinese, Windows, English, standalone settings labels and keypad Enter. The extra component check above ran separately.

```sh
node node_modules/vitest/vitest.mjs run src/renderer/utils/__tests__/input.test.ts src/shared/utils/__tests__/shortcut.test.ts src/renderer/components/composer/variants/__tests__/AgentComposer.test.tsx --maxWorkers=2
tsrs --noEmit --fast -p tsconfig.web.json --composite false
oxfmt --check src/renderer/utils/input.ts src/renderer/components/composer/variants/AgentComposer.tsx src/renderer/utils/__tests__/input.test.ts
oxlint --threads=2 src/renderer/utils/input.ts src/renderer/components/composer/variants/AgentComposer.tsx src/renderer/utils/__tests__/input.test.ts
```

The web type check, scoped format and lint checks passed. Commands used the installed binaries with `CHERRY_RELEASE_JS_ONLY=true`. Invoking pnpm with automatic dependency installation initially stopped at the native better-sqlite3 rebuild because this Windows machine lacks Visual Studio build tools. No native desktop build was run.
