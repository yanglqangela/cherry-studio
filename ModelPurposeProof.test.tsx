import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { ENDPOINT_TYPE } from '@shared/data/types/model'
import { inferModelPurpose } from '../modelPurpose'
import { ModelPurposeFields } from '../ModelPurposeFields'

vi.unmock('@cherrystudio/ui')

vi.mock('react-i18next', async (importOriginal) => {
  const { default: catalog } = await import('@renderer/i18n/locales/zh-cn.json')
  return {
    ...(await importOriginal<object>()),
    useTranslation: () => ({ t: (key: string) => (catalog as Record<string, string>)[key] ?? key })
  }
})

it('displays a custom model saved with both image endpoints', () => {
  const purpose = inferModelPurpose({
    endpointTypes: [ENDPOINT_TYPE.OPENAI_IMAGE_GENERATION, ENDPOINT_TYPE.OPENAI_IMAGE_EDIT]
  })
  const { container } = render(
    <ModelPurposeFields
      purpose={purpose}
      chatEndpointType={ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS}
      chatEndpointTypes={[ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]}
      onPurposeChange={vi.fn()}
      onChatEndpointTypeChange={vi.fn()}
    />
  )
  console.log('OBSERVED', JSON.stringify({ purpose, html: container.innerHTML }))
  expect(purpose).toBe('image-generation-and-edit')
})
