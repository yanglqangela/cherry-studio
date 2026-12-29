# Regenerate command verification for #30767

- Upstream baseline `dbec73d355cc04022812ba147032392ece603e88`.
- Windows x64, Node.js 26.15.1, pnpm 12.6.0. JavaScript renderer tests use the real message-menu component, English translations, button and command dispatcher. The injected regenerate action simulates the asynchronous wait.
- The test renders a paused assistant reply before processing state arrives. It double-clicks Regenerate with the first action still pending, checks how often the action was called and whether Regenerate and Copy are enabled, rejects that action, then retries.

## Replay

With a clean worktree and dependencies available, apply just the two test files to the baseline. Run the first command. Reapply the two implementation files and repeat. Run the remaining checks on the candidate.

```powershell
$env:CHERRY_RELEASE_JS_ONLY = 'true'
$frame = 'src/renderer/components/chat/messages/frame'
pnpm test:renderer "$frame/__tests__/MessageMenuBar.translationCopy.test.tsx" -t 'disables only Regenerate'
pnpm test:renderer "$frame/__tests__/MessageMenuBar.translationCopy.test.tsx" "$frame/__tests__/messageMenuBarActions.test.tsx" src/renderer/pages/home/hooks/__tests__/useChatWriteActions.test.tsx
pnpm check --plan --base dbec73d3
pnpm change:scope --base dbec73d3
pnpm docs:affected --base dbec73d3
git diff --check dbec73d3
```

## Scope

The UI guard lives in one mounted message menu. The admission check in Main, stream transport and model picker are unchanged. #30857 protects the in-place retry in the Home write hook. This change handles visible button availability immediately, and the two changes touch different files. It does not serialize calls made through independent views. No packaged desktop, live provider, native menu or cross-window test was run.

## Fault evidence

On the unmodified production files, the new test failed at the call-count assertion. The double click while the first request was held open sent two calls for the same assistant message. This reproduces the window in #30767 before the renderer sees processing. The command guard prevents consecutive dispatches within one mounted menu and the enabled-state rule keeps the visible control unavailable while that command is pending.

The staged diff passed the whitespace check, the change scope check and Oxfmt 0.61.0 on all four changed files. The planner selected the renderer. The affected documentation references cover project structure, chat behavior and testing. There is no change to a documented API or the conversation history contract.

On the candidate, the same focused test passed (1 passed, 5 unrelated cases skipped by the title filter). The real Regenerate button received one action for the double click and was disabled. Copy remained enabled. After the injected action rejected, Regenerate was enabled again. Clicking it once more raised the action count to two. The held request and the rejection are controlled test inputs. This is a DOM interaction test, with no desktop recording.

## Full renderer check

All 117 tests across the three files listed above passed.

| Interaction | Original action count | Updated action count | Updated Regenerate | Updated Copy |
| --- | --- | --- | --- | --- |
| Before clicking | 0 | 0 | enabled | enabled |
| Double-click, request held open | 2 | 1 | disabled | enabled |
| First request rejected | baseline stopped at duplicate assertion | 1 | enabled | not asserted |
| Click again | baseline stopped at duplicate assertion | 2 | not asserted | not asserted |

## Tested revision

Signed PR head `87af60c5760995d66016dab346bd9a557fbd8899`, tree `62fb6f0f386ee6530dfd79c7f97cd7efacc07bc2`. The fork branch is based on `44a72c26`. The tests ran on the change integrated into upstream `dbec73d3`, using a separate checkout with local dependency copies. The changed source and test files were compared to the merge tree of this signed commit. Oxfmt, Oxlint and the Git whitespace check passed for the changed code. No packaged desktop screenshots or video were captured.
