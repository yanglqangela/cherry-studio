# Skills.sh descriptor discovery · #30502

I used Windows, Node.js 26.15.1, Vitest and a disposable Git repository with the same contents on `f222d9a87d1788968d821a3c039a6e057ce32e52` and `50551341c5521a0e95047ef3ee2a3341a6cf3261`. The [fixture](./SkillsShProof.test.ts) sends the Git fetch to a local repository with only file transport allowed. It calls fetchRemoteSkill for the Skills.sh source, checks out descriptors, resolves the member by the name in its frontmatter and reads a second file in the materialized skill.

### Observations

| Repository layout | Before | After |
| --- | --- | --- |
| `.agent-skills/sample/SKILL.md` | `No SKILL.md found for the specified skill: demo` | Read `.agent-skills` from the selected skill's extra file |
| `skills/sample/SKILL.md` | Read `skills` | Read `skills` |

Both layouts contain other descriptors with the same name inside `nested/.agent-skills` and `.unrelated`. Selecting those would either produce an ambiguity or return the wrong extra file. No external marketplace requests or desktop interactions were needed.

### Replay

Copy the fixture to `src/main/features/plugins/skills/__tests__/SkillsShProof.test.ts` in each checkout, then run from the repository root.

```sh
node node_modules/vitest/vitest.mjs run src/main/features/plugins/skills/__tests__/SkillsShProof.test.ts --silent=false
```

### Repository checks

```sh
node node_modules/vitest/vitest.mjs run src/main/utils/__tests__/markdownParser.directories.test.ts src/main/features/plugins/skills/__tests__/skillRemoteSource.test.ts --maxWorkers=2
node node_modules/vitest/vitest.mjs run src/main/features/plugins/skills/__tests__/skillInstallArchive.test.ts -t '^(?!.*rejects a selected skill directory that is a symlink)'
```

The new root case returned an empty array with the updated test on the base. Directory discovery and remote-source suites passed all 59 tests on the PR. Node type checking, scoped oxlint and oxfmt passed.

The follow-up adds a regression at the real Skills.sh name resolver. On the base the new test threw `No SKILL.md found for the specified skill: reviewed-skill`. On the PR it resolved by frontmatter despite a different folder name. After a second descriptor declared the same name the installer rejected the ambiguous result.

On the new head 74 tests passed. The command excludes two directory symlink tests because Windows denied symlink creation on both the original base and the first PR revision. Both passed on Linux CI on [the first revision](https://github.com/CherryHQ/cherry-studio/actions/runs/52098023641/job/161092332044), along with all other skills tests. That job had one failure in LocalAgentInstallService.test.ts outside these suites. A local run of that CLI test stopped at its own symlink setup. The local Git layout fixture also passed both cases on the new head.
