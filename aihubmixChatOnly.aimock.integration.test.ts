import { resolve } from 'node:path'

import { setupAiPipeline } from '@test-helpers/ai'
import { setupTestDatabase } from '@test-helpers/db'
import { MockMainPreferenceServiceUtils } from '@test-mocks/main/PreferenceService'
import { net } from 'electron'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { application } from '@application'
import { userModelTable } from '@data/db/schemas/userModel'
import { userProviderTable } from '@data/db/schemas/userProvider'
import '@data/services/ProviderRegistryService'
import { AiService } from '@main/ai/AiService'
import { AiStreamManager } from '@main/ai/streamManager/AiStreamManager'
import { BaseService } from '@main/core/lifecycle'
import { ENDPOINT_TYPE, MODEL_CAPABILITY } from '@shared/data/types/model'

const mocks = vi.hoisted(() => ({
  manager: undefined as AiStreamManager | undefined,
  ai: undefined as AiService | undefined
}))

vi.mock('@application', async () => {
  const { mockApplicationFactory, defaultServiceInstances } = await import('@test-mocks/main/application')
  const overrides = {
    ...defaultServiceInstances,
    AiStreamManager: {
      streamPrompt: (input: Parameters<AiStreamManager['streamPrompt']>[0]) => mocks.manager!.streamPrompt(input),
      abort: (id: string) => mocks.manager!.abort(id, 'client disconnected')
    },
    AiService: {
      streamText: (input: Parameters<AiService['streamText']>[0]) => mocks.ai!.streamText(input)
    }
  }
  return mockApplicationFactory(overrides)
})

describe('GPT-5.1 with a Chat Completions endpoint hint via Cherry AiService', () => {
  const dbh = setupTestDatabase()
  const ai = setupAiPipeline({ wireTap: true })
  beforeEach(() => {
    const localFetch = globalThis.fetch
    const origins = [ai.baseUrl, ai.server.mockUrl].map((value) => new URL(value))
    if (origins.some((url) => !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) {
      throw new Error('Expected loopback servers')
    }
    const guarded: typeof fetch = async (input, init) => {
      const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url)
      if (!origins.some((allowed) => allowed.origin === url.origin)) throw new Error('Blocked ' + url.origin)
      return localFetch(input, { ...init, redirect: 'error' })
    }
    vi.stubGlobal('fetch', guarded)
    vi.mocked(net.fetch).mockImplementation(guarded)
    MockMainPreferenceServiceUtils.resetMocks()
    BaseService.resetInstances()
    mocks.manager = new AiStreamManager()
    mocks.ai = new AiService()

    const getPath = vi.mocked(application.getPath).getMockImplementation()!
    vi.spyOn(application, 'getPath').mockImplementation((key, file) =>
      key === 'feature.provider_registry.data'
        ? resolve('packages/provider-registry/data', file ?? '')
        : getPath(key, file)
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function seedProvider(providerId: 'aihubmix' | 'openai') {
    dbh.db
      .insert(userProviderTable)
      .values({
        providerId,
        presetProviderId: providerId,
        name: providerId,
        isEnabled: true,
        orderKey: 'a0',
        apiKeys: [{ id: 'k1', key: 'aimock-key', isEnabled: true }],
        endpointConfigs: {
          // A preset can add a Responses route. Keep every possible destination local.
          [ENDPOINT_TYPE.OPENAI_RESPONSES]: {
            baseUrl: ai.baseUrl,
            adapterFamily: providerId
          },
          [ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]: {
            baseUrl: ai.baseUrl,
            adapterFamily: providerId
          }
        },
        defaultChatEndpoint: ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS
      })
      .run()

    dbh.db
      .insert(userModelTable)
      .values({
        id: `${providerId}::gpt-5.1`,
        providerId,
        modelId: 'gpt-5.1',
        name: 'GPT-5.1',
        capabilities: [MODEL_CAPABILITY.REASONING],
        reasoning: {
          controls: [{ kind: 'effort', values: ['none', 'low', 'medium', 'high'] }],
          selectableEfforts: ['none', 'low', 'medium', 'high']
        },
        parameters: {
          temperature: { supported: true },
          topP: { supported: true }
        },
        supportsStreaming: true,
        isEnabled: true,
        orderKey: 'a0',
        endpointTypes: [ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]
      })
      .run()
  }

  it.each([
    ['aihubmix', 'high'],
    ['aihubmix', 'none'],
    ['openai', 'high'],
    ['openai', 'none']
  ] as const)('%s transmits %s and returns the provider output', async (providerId, effort) => {
    seedProvider(providerId)
    ai.on({ model: 'gpt-5.1' }, { content: 'Chat reply OK' })
    const result = await mocks.ai!.generateText({
      uniqueModelId: `${providerId}::gpt-5.1`,
      conversation: { id: 'conv-aihubmix-reasoning' },
      prompt: 'Hi',
      reasoningEffort: effort
    })
    expect(result.text).toBe('Chat reply OK')
    expect(ai.wireRequests).toHaveLength(1)
    const { status, path, body } = ai.wireRequests[0]
    console.log(
      'OBSERVED',
      JSON.stringify({
        providerId,
        effort,
        path,
        status,
        model: body.model,
        hasReasoning: Object.hasOwn(body, 'reasoning'),
        reasoning: body.reasoning ?? null,
        reasoning_effort: body.reasoning_effort,
        text: result.text
      })
    )
    expect(status).toBe(200)
    expect(body.model).toBe('gpt-5.1')
    if (providerId === 'aihubmix') {
      expect(path).toBe('/v1/responses')
      expect(body.reasoning).toMatchObject({ effort })
    } else {
      expect(path).toBe('/v1/chat/completions')
      expect(body.reasoning_effort).toBe(effort)
    }
  })
})
