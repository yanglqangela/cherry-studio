# Custom image model purpose · #29245

Windows, Node.js 26.15.1, Vitest in the renderer project. Both revisions received the same two endpoint types in generation-first order and used the zh-CN catalog.

| Revision | Selected purpose on opening the model | Fieldset |
| --- | --- | --- |
| Base `f31a685b5bc709cfaea0d91877fba11a4d2bbaec` | `image-generation` | Three options |
| PR `c7f1198b3a91baee946b88e0701041176fdf63c8` | `image-generation-and-edit` | Four options |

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

Apply only the two changed test files to the base to see the failures. Run the same command on the PR.

```sh
node node_modules/vitest/vitest.mjs run src/renderer/pages/settings/ProviderSettings/ModelList/ModelDrawer/__tests__/modelPurpose.test.ts src/renderer/pages/settings/ProviderSettings/ModelList/__tests__/ModelDrawer.test.tsx --maxWorkers=2
```

The base passed 49 cases and failed 3. It lacked the combined option, classified the saved model as generation-only and omitted image input for the combined selection. The PR passed all 52 cases. The tests cover saving both endpoints, reopening either ordering and switching back to a single purpose.

Renderer type checking, scoped oxlint and oxfmt, locale synchronization and key checks passed. I used the installed JS tools directly with CHERRY_RELEASE_JS_ONLY=true. A full native rebuild requires additional Visual Studio build tools on this machine.
