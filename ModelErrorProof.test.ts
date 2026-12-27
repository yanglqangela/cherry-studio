import { submissionState } from '../../../../../packages/agent-runtime-pi-durable/src/inputLookup'
import { APICallError } from 'ai'
import { expect, it } from 'vitest'
import { classifyAiSdkFailure } from '@main/ai/runtime/aiSdk/failureFacts'
import { shouldReportFailure } from '@shared/utils/errorReporting'
import { nativeOutcomeTerminal } from '../nativeSubmission'

it('compares reporting decisions across the native relay', () => {
  const message = 'The model "qwen4-35b-a3b-compact" is not loaded; currently serving "iq3_s".'
  const thread = { backendId: 'pi-durable', id: 'sample' } as Parameters<typeof submissionState>[0]
  const input = { type: 'input', id: 1, conversationId: 1 } as const
  function relay(detail: string, path: 'submission' | 'message' = 'submission') {
    const result = path === 'submission'
      ? submissionState(thread, {
          ...input, status: 'unanswered', reason: 'model_error', detail
        } as Parameters<typeof submissionState>[1])
      : submissionState(thread, {
          ...input, status: 'done', entry: 1, answer: 2
        } as Parameters<typeof submissionState>[1], {
          model: [{ role: 'assistant', content: [], stopReason: 'error', errorMessage: detail }]
        } as Parameters<typeof submissionState>[2])
    expect(result.outcome).toBe('failed')
    expect(result.error?.code).toBe(path === 'submission' ? 'model_error' : 'model-error')
    const terminal = nativeOutcomeTerminal(result)
    if (terminal?.status !== 'error') throw new Error('Expected failure')
    expect(terminal.error.message).toBe(detail)
    expect(terminal.error).not.toHaveProperty('statusCode')
    return terminal.error
  }
  const cases = {
    http: new APICallError({ message, statusCode: 404, requestBodyValues: {}, url: 'https://provider.invalid' }),
    submission: relay(message),
    message: relay(message, 'message'),
    unknown: relay('Unexpected failure during evaluation'),
    ordinary: new Error(message),
    defect: Object.assign(new TypeError(message), { reason: 'model-error' })
  }
  const outcomes = Object.entries(cases).map(([label, error]) => {
    const facts = classifyAiSdkFailure(error)
    const reportable = shouldReportFailure(facts)
    console.log('OBSERVED', label, JSON.stringify({ facts, reportable }))
    return reportable
  })
  expect(outcomes).toEqual([false, false, false, true, true, true])
})
