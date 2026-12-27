import { APICallError } from 'ai'
import { expect, it } from 'vitest'
import { classifyAiSdkFailure } from '@main/ai/runtime/aiSdk/failureFacts'
import { shouldReportFailure } from '@shared/utils/errorReporting'
import { nativeOutcomeTerminal } from '../nativeSubmission'

it('compares reporting decisions across the native relay', () => {
  const message = 'The model "qwen4-35b-a3b-compact" is not loaded; currently serving "iq3_s".'
  function relay(detail: string) {
    const terminal = nativeOutcomeTerminal({
      outcome: 'failed',
      error: { operation: 'input', code: 'model-error', message: detail }
    })
    if (terminal?.status !== 'error') throw new Error('Expected failure')
    expect(terminal.error.message).toBe(detail)
    expect(terminal.error).not.toHaveProperty('statusCode')
    return terminal.error
  }
  const cases = {
    http: new APICallError({ message, statusCode: 404, requestBodyValues: {}, url: 'https://provider.invalid' }),
    relayed: relay(message),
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
  expect(outcomes).toEqual([false, false, true, true, true])
})
