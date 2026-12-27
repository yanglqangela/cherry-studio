# Skills.sh descriptor discovery · #30502

I used Windows, Node.js 26.15.1, Vitest and a disposable Git repository with the same contents on `f222d9a87d1788968d821a3c039a6e057ce32e52` and `e4c822adf8f74cded452014559812dbdf662279c`. The [fixture](./SkillsShProof.test.ts) sends the Git fetch to a local repository with only file transport allowed. It calls fetchRemoteSkill for the Skills.sh source, checks out descriptors, resolves the member by the name in its frontmatter and reads a second file in the materialized skill.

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
node node_modules/vitest/vitest.mjs run src/main/features/plugins/skills/__tests__/skillInstallArchive.test.ts
```

The new root case returned an empty array with the updated test on the base. Directory discovery and remote-source suites passed all 59 tests on the PR. Node type checking, scoped oxlint and oxfmt passed.

In the additional archive suite 14 of 16 passed on each revision. Windows denied creation of both directory symlinks with EPERM before the assertions ran. I reran the two cases in a temporary copy using the Windows junction type for the fixture links. Both passed there. That check covers junctions only. The original symbolic-link cases still need a symlink-capable environment.
