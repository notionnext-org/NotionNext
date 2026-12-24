import { render } from '@testing-library/react'
import { CopilotProvider } from '@/components/TanglyCopilot/CopilotProvider'
import { CopilotWorkspace } from '@/components/TanglyCopilot/CopilotWorkspace'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    NOTION_CONFIG: { COPILOT_ENABLE: false },
    isDarkMode: false
  })
}))

jest.mock('@/lib/config', () => ({
  siteConfig: (key, fallback, notionConfig) => {
    if (notionConfig && key in notionConfig) return notionConfig[key]
    return fallback
  }
}))

describe('CopilotWorkspace when Copilot is disabled', () => {
  it('renders null without throwing when messages is omitted from disabled context', () => {
    const { container } = render(
      <CopilotProvider>
        <CopilotWorkspace />
      </CopilotProvider>
    )
    expect(container.firstChild).toBeNull()
  })
})
