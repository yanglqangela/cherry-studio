import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

vi.mock('@application', async () => {
  const { mockApplicationFactory } = await import('@test-mocks/main/application')
  return mockApplicationFactory()
})
vi.mock('@main/utils/commandResolver', () => ({ findExecutableInEnv: async () => 'git' }))
vi.mock('@main/utils/shellEnv', () => ({ getShellEnv: async () => ({}) }))
vi.mock('@main/utils/processRunner', async (original) => ({
  ...(await original<object>()),
  executeCommand: async (_cmd: string, args: string[]) => {
    const local = args.map(arg => arg.includes('github.com/') ? pathToFileURL(repo).href : arg)
    return git(local)
  }
}))
vi.mock('../skillInstallArchive', async (original) => ({
  ...(await original<object>()),
  createTempDir: async () => mkdtemp(join(repo, 'checkout-'))
}))

const { fetchRemoteSkill } = await import('../skillRemoteSource')
let repo: string
function git(args: string[]) {
  return execFileSync('git', args, {
    cwd: repo, encoding: 'utf8', windowsHide: true,
    env: { ...process.env, GIT_ALLOW_PROTOCOL: 'file', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null' }
  })
}
afterEach(async () => {
  if (repo) await rm(repo, { force: true, recursive: true })
})

it.each(['.agent-skills', 'skills'])('checks out a named skill from %s', async (root) => {
  repo = await mkdtemp(join(tmpdir(), 'skills-sh-layout-'))
  git(['init', '-q'])
  for (const parent of [root, 'nested/.agent-skills', '.unrelated']) {
    const base = join(repo, parent, 'sample')
    await mkdir(base, { recursive: true })
    await writeFile(join(base, 'SKILL.md'), '---\nname: demo\ndescription: Demo skill\n---\n# Demo\n')
    await writeFile(join(base, 'extra.txt'), parent)
  }
  git(['add', '.'])
  git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'fixture'])
  const { skillDir } = await fetchRemoteSkill('skills.sh', 'owner/repo/demo')
  const observed = await readFile(join(skillDir, 'extra.txt'), 'utf8')
  console.log('OBSERVED', root, observed)
  expect(observed).toBe(root)
})
