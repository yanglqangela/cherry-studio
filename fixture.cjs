const fs = require('node:fs')
const original = 'src/renderer/components/composer/variants/__tests__/AgentComposer.test.tsx'
const target = original.replace('.test.tsx', 'HintProof.test.tsx')
const source = fs.readFileSync(original, 'utf8')
const oldHook = "useTranslation: () => ({ t, i18n: { resolvedLanguage: 'en-US' } })"
const marker = "  it('refreshes the idle placeholder in both language directions with a stable translator'"
if (!source.includes(marker) || !source.includes(oldHook)) throw new Error('Fixture changed')
const mock = `vi.mock('@renderer/utils/platform', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@renderer/utils/platform')>()),
  isMac: true,
  isWin: false,
  platform: 'darwin'
}))

`
const test = `  it('checks the Chinese macOS streaming hint', () => {
    const key = 'agent.input.placeholder_streaming'
    mocks.translate = (k, options) => {
      if (k !== key) return k
      const { sendKey, steerKey } = options as unknown as { sendKey: string; steerKey: string }
      return zhCn[key].replace('{{sendKey}}', sendKey).replace('{{steerKey}}', steerKey)
    }
    render(
      <AgentComposer
        agentId="agent-1"
        sessionId="session-1"
        sendMessage={mocks.sendMessage}
        stop={mocks.stop}
        isStreaming
      />
    )
    console.log('OBSERVED', JSON.stringify({placeholder: mocks.surfaceProps?.placeholder}))
    expect(mocks.surfaceProps?.placeholder).toBe('智能体运行中 — ↩︎ 排队发送，⌘↩︎ 立即引导')
  })

`
const suite = mock + source.replace(oldHook, oldHook.replace('en-US', 'zh-CN')).replace(marker, test + marker)
fs.writeFileSync(target, suite, { flag: 'wx' })
