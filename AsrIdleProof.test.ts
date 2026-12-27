import { createHost } from '@main/core/utilityProcess/__tests__/hostTestUtils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('@application', async () => {
  const { mockApplicationFactory } = await import('@test-mocks/main/application')
  return mockApplicationFactory()
})
vi.mock('../../installation/RuntimeArtifactManager', () => ({
  runtimeArtifactManager: { entryPath: (id: string) => `/bindings/${id}.node` }
}))

const { asrInferenceProcess } = await import('../../capabilities/asr/AsrInferenceService')
const { embeddingInferenceProcess, ocrInferenceProcess } = await import('../inferenceProcess')

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it.each([asrInferenceProcess, embeddingInferenceProcess, ocrInferenceProcess])(
  'tracks exits and respawns with the $id timer',
  async ({ id, idleTimeoutMs }) => {
    const { host, adapter } = createHost({ definition: { idleTimeoutMs } })
    await host.request('ping', undefined)
    const first = adapter.spawns[0].child
    await vi.advanceTimersByTimeAsync(60_000)
    const exitedAt60s = first.exited
    await vi.advanceTimersByTimeAsync(240_000)
    await host.request('ping', undefined)
    const spawnsAt5min = adapter.spawns.length
    const last = adapter.spawns[spawnsAt5min - 1].child
    await vi.advanceTimersByTimeAsync(idleTimeoutMs! - 1)
    const exitedBeforeDeadline = last.exited
    await vi.advanceTimersByTimeAsync(1)
    const exitedAtDeadline = last.exited
    console.log('OBSERVED', JSON.stringify({
      id, idleTimeoutMs, exitedAt60s, spawnsAt5min, exitedBeforeDeadline, exitedAtDeadline
    }))
    expect(exitedBeforeDeadline).toBe(false)
    expect(exitedAtDeadline).toBe(true)
    expect(spawnsAt5min).toBe(id === 'inference.asr' ? 1 : 2)
  }
)
