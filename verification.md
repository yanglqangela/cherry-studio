# Verification for CherryHQ/cherry-studio #30823

The manual Ollama sync can now add image recognition to an existing custom tag. The renderer sends discovered IDs. The main process checks the provider and saved modality intent and merges into current capabilities in the existing write transaction. It never removes capabilities based on missing discovery data. This covers the explicit empty input list that a renderer-only capability patch cannot distinguish from legacy defaults.

## Setup

Windows x64, Node.js 26.15.1, Vitest 5.1.2. Use a disposable checkout of dbec73d355cc04022812ba147032392ece603e88 with the candidate changes. Tests ran in a separate integration checkout using local dependency copies. The package downloads for the isolated issue tree were stopped because of unrelated large optional runtime packages. The four production files matched the staged patch exactly. Test files were also formatted with Oxfmt.

## Replay

The regression suites exercise the actual management hook with controlled discovery responses, the model handler with a mocked service and the model service with SQLite and production migrations. Start a saved tag with function calling, a custom name, notes and a context window. Disable all input modalities explicitly on a second tag. Keep a preset, a tag omitted from discovery and an identically named tag under another provider. Apply the same vision sync twice, read the persisted model by key and check the consumer predicate isVisionModel.

```powershell
$env:CHERRY_RELEASE_JS_ONLY = 'true'
$tests = @(
  'src/main/data/services/__tests__/ModelService.test.ts',
  'src/main/data/api/handlers/__tests__/models.test.ts',
  'src/renderer/pages/settings/ProviderSettings/ModelList/__tests__/useProviderModelPullReconcile.test.ts'
)
pnpm exec vitest run --maxWorkers=3 $tests -t 'persists newly discovered Ollama|ignores vision hints|passes discovered vision IDs|sends an Ollama vision|outdated Ollama discovery'
pnpm exec vitest run --maxWorkers=3 $tests src/main/ai/provider/__tests__/listModels.test.ts src/renderer/pages/settings/ProviderSettings/utils/__tests__/modelSync.test.ts
```

## Observations

- With the new tests on baseline production code, three failed. The hook made no reconciliation request, SQLite returned only function calling for the saved tag and the handler rejected the new field.
- All five targeted tests passed on the candidate. The saved tag accepted image input after re-reading it, kept its existing capability, name, notes and context window, and acquired no duplicate capabilities on repeat sync. Model membership was unchanged.
- With the stale-response guard removed, the earlier response issued one unexpected reconciliation request. With explicit input protection removed, the opted-out row incorrectly acquired image recognition. Without the provider check an OpenAI row acquired image recognition. Without ID validation the handler accepted another provider's ID with HTTP 200. These four deliberate faults failed their assertions. The temporary faults were removed.
- The restored implementation passed all 372 tests across five suites. The integration logs were independently inspected to confirm the intended assertions.
- Oxfmt, Git whitespace checks, scope, validation planning, affected-docs inspection and the bilingual pairing checks for the new note passed. The new note passes the repository format validator in isolation. An unrelated existing note, 2026-12-27-composer-draft-ownership.md, failed the repository-wide note check.

## Limits

The tests cover metadata discovery, storage and consumer eligibility. No live Ollama server, packaged desktop, macOS session, OCR or end-to-end PNG send was used. No database migration or new endpoint is involved. This is an additive refresh. A tag switched back to a text-only model can have image input disabled manually.



## Tested revision

Signed PR head `8f8d7b2c581ccd7bd661610ceb446f2e51acac47`, tree `ba752d1f84a651e785beec89fa1ce52de348e8dd`. The fork branch is based on `44a72c26`. The tests ran on the change integrated into upstream `dbec73d3`, using a separate checkout with local dependency copies. The changed source and test files were compared to the merge tree of this signed commit. Oxfmt, Oxlint and the Git whitespace check passed for the changed code. No packaged desktop screenshots or video were captured.
