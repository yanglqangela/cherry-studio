# Custom image model purpose · #29245

Windows, Node.js 26.15.1, Vitest in the renderer project. Both revisions received the same two endpoint types in generation-first order and used the zh-CN catalog.

| Revision | Selected purpose on opening the model | Fieldset |
| --- | --- | --- |
| Base `f31a685b5bc709cfaea0d91877fba11a4d2bbaec` | `image-generation` | Three options |
| PR `cea05278e3ca5f187b22917580fe0e727e1fc2fe` | `image-generation-and-edit` | Four options |

### Before

![Before, generation alone selected](./before.png)

### After

![After, generation and editing selected](./after.png)

The captures show the DOM emitted by the real ModelPurposeFields component with a test stylesheet. They isolate the selection state. Layout in Electron and live provider requests were outside this check.

### Replay

Copy [the fixture](./ModelPurposeProof.test.tsx) to `src/renderer/pages/settings/ProviderSettings/ModelList/ModelDrawer/__tests__/ModelPurposeProof.test.tsx` on each revision, then run the following from the repository root with dependencies installed.

```sh
node node_modules/vitest/vitest.mjs run src/renderer/pages/settings/ProviderSettings/ModelList/ModelDrawer/__tests__/ModelPurposeProof.test.tsx --silent=false
```

The fixture prints the inferred value and markup. Its assertion failed on the base and passed on the PR. The captures render that printed markup with identical styling.

### Regression checks

Run the following on the PR head.

```sh
node node_modules/vitest/vitest.mjs run src/renderer/pages/settings/ProviderSettings/ModelList/ModelDrawer/__tests__/modelPurpose.test.ts src/renderer/pages/settings/ProviderSettings/ModelList/__tests__/ModelDrawer.test.tsx src/main/ai/__tests__/AiService.test.ts src/main/ai/provider/__tests__/endpoint.test.ts --maxWorkers=2
```

All 401 tests passed across the four suites. The drawer tests use the actual Add button, reopen a dual model and inspect the update payload when switching to generation alone. Audio input is preserved. Image input is removed unless image recognition is independently enabled.

The production SDK builds both requests and an intercepted fetch records the URLs without contacting a provider. Here are the results with the same model and a text-only prompt followed by a prompt with a PNG reference.

| Endpoint order | Dedicated URL left blank | Generation destination | Edit destination |
| --- | --- | --- | --- |
| Generation first | Neither | generate.example.com | edit.example.com |
| Edit first | Neither | generate.example.com | edit.example.com |
| Generation first | Edit | generate.example.com | chat.example.com |
| Edit first | Generation | chat.example.com | edit.example.com |

The asserted paths are `/v1/images/generations` and `/v1/images/edits`. On the first PR revision `c7f1198b3a91baee946b88e0701041176fdf63c8`, the four new request checks all used the first host incorrectly for one operation, and autosave kept edit-only image input. To reproduce those five failures, apply only the changes to AiService.test.ts and ModelDrawer.test.tsx from the follow-up commit to that revision and run the same suites.

On the original base, three initial tests failed for the absent option, single-purpose inference and missing image input. The same zh-CN component check above passed on the new head. Node and web type checks, scoped oxlint and oxfmt, documentation links and structure passed. The 18 locale files passed sync and key checks in the first revision and are unchanged in the follow-up. I used installed JS tooling with CHERRY_RELEASE_JS_ONLY=true on Windows.
