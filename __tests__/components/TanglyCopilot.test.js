import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  CitationCardGroup,
  LeadCaptureCard,
  ProductBridgeCardGroup
} from '@/components/TanglyCopilot/CopilotGenerativeCards'
import { CopilotProvider } from '@/components/TanglyCopilot/CopilotProvider'
import {
  CopilotArticleEndCallout,
  CopilotDynamicIsland,
  CopilotHeroCommandBar,
  CopilotNavbarTrigger
} from '@/components/TanglyCopilot/CopilotTriggers'
import { CopilotWorkspace } from '@/components/TanglyCopilot/CopilotWorkspace'
import ExternalPlugins from '@/components/ExternalPlugins'

const mockConfig = {
  COPILOT_ENABLE: 'true',
  AI_CHAT_API: 'https://legacy.example.com/api/chat',
  DOCS_CHAT_API: 'https://legacy.example.com/api/docs-chat'
}

jest.mock('styled-jsx/style', () => function MockStyledJsx() {
  return null
})

jest.mock('@/lib/db/notion/convertInnerUrl', () => ({
  convertInnerUrl: jest.fn()
}))

jest.mock('@/components/DocsChat', () => function MockDocsChat() {
  return <div data-testid='mock-legacy-docschat' />
})

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/',
    asPath: '/',
    push: jest.fn(),
    events: { on: jest.fn(), off: jest.fn() }
  })
}))

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    NOTION_CONFIG: mockConfig,
    isDarkMode: false,
    onLoading: false,
    siteInfo: { title: 'Tangly Blog' },
    post: { id: 'p-1', slug: 'ai-workflow', title: 'AI 工作流实战', category: 'AI' },
    locale: { COMMON: {}, NAV: {} }
  })
}))

jest.mock('@/lib/config', () => ({
  siteConfig: (key, defaultVal, notionCfg) => {
    const cfg = notionCfg || mockConfig
    if (Object.prototype.hasOwnProperty.call(cfg, key)) {
      return cfg[key]
    }
    return defaultVal
  }
}))

describe('Tangly Copilot UI triggers, workspace and legacy widget isolation', () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = jest.fn()
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            ok: true,
            chips: ['问题 A', '问题 B', '问题 C'],
            carouselPrompts: ['引导语 1'],
            quota: { unlocked: false, limit: 8, remaining: 8 },
            knowledgeStats: { docsCount: 100, chunksCount: 900 }
          })
      })
    )
  })

  it('suppresses legacy DocsChat widget completely when COPILOT_ENABLE=true', () => {
    const { container } = render(<ExternalPlugins NOTION_CONFIG={mockConfig} />)
    expect(container.querySelector('.docs-chat-fab')).toBeNull()
    expect(screen.queryByRole('button', { name: 'AI 助手' })).toBeNull()
  })

  it('renders triggers cleanly and opens workspace on click', () => {
    render(
      <CopilotProvider post={{ id: 'p-1', slug: 'ai-workflow', title: 'AI 工作流实战', category: 'AI' }}>
        <CopilotNavbarTrigger />
        <CopilotHeroCommandBar />
        <CopilotDynamicIsland />
        <CopilotArticleEndCallout />
        <CopilotWorkspace />
      </CopilotProvider>
    )

    expect(screen.getByTestId('tc-navbar-trigger')).toBeInTheDocument()
    expect(screen.getByTestId('tc-hero-command-bar')).toBeInTheDocument()
    expect(screen.getByTestId('tc-dynamic-island')).toBeInTheDocument()
    expect(screen.getByTestId('tc-article-end-callout')).toBeInTheDocument()
    expect(screen.queryByTestId('tc-workspace')).toBeNull()

    fireEvent.click(screen.getByTestId('tc-navbar-trigger'))
    expect(screen.getByTestId('tc-workspace')).toBeInTheDocument()
  })

  it('renders generative citation, product bridge, and submits LeadCaptureCard cleanly', async () => {
    global.fetch = jest.fn(url => {
      if (String(url).includes('/lead')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              ok: true,
              unlockedDailyTurns: 25,
              message: '✅ 已送达 Tangly 私人工作台，并附上本次对话简报，Tangly 将在 24h 内与你对接'
            })
        })
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            ok: true,
            chips: ['问题 A', '问题 B', '问题 C'],
            carouselPrompts: ['引导语 1'],
            quota: { unlocked: false, limit: 8, remaining: 8 },
            knowledgeStats: { docsCount: 100, chunksCount: 900 }
          })
      })
    })

    render(
      <CopilotProvider post={{ id: 'p-1', slug: 'ai-workflow', title: 'AI 工作流实战', category: 'AI' }}>
        <CitationCardGroup
          card={{
            type: 'citation',
            citations: [
              { title: 'AI 编程分工实录', url: 'https://blog.tangly1024.com/article/ai-coding', category: 'AI' }
            ]
          }}
        />
        <ProductBridgeCardGroup
          card={{
            type: 'product_bridge',
            reason: '推荐主站工具体验',
            products: [
              { id: 'tangly-starter', name: 'Tangly Starter', url: 'https://starter.tangly1024.com', description: '全栈脚手架', badge: '开源', ctaLabel: '体验' }
            ]
          }}
        />
        <LeadCaptureCard
          card={{
            type: 'lead_capture',
            presetDirection: 'AI工作流顾问',
            suggestedPainPoint: '想搭建一人公司官网'
          }}
        />
      </CopilotProvider>
    )

    expect(screen.getByText('AI 编程分工实录')).toBeInTheDocument()
    expect(screen.getByText('Tangly Starter')).toBeInTheDocument()
    const contactInput = screen.getByPlaceholderText('微信号或邮箱（必填）*')
    fireEvent.change(contactInput, { target: { value: 'wechat_tangly_test' } })
    fireEvent.click(screen.getByRole('button', { name: /发送简报并解锁额度/ }))

    await waitFor(() => {
      expect(screen.getByText(/已送达 Tangly 私人工作台/)).toBeInTheDocument()
    })
  })

  it('activates Private Chief of Staff skin when /admin secret succeeds', async () => {
    global.fetch = jest.fn(url => {
      if (String(url).includes('/admin')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ ok: true, isAdmin: true })
        })
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            ok: true,
            chips: ['A', 'B', 'C'],
            carouselPrompts: ['P'],
            quota: { unlocked: false, limit: 8, remaining: 8 },
            knowledgeStats: { docsCount: 100, chunksCount: 900 }
          })
      })
    })

    render(
      <CopilotProvider>
        <CopilotNavbarTrigger />
        <CopilotWorkspace />
      </CopilotProvider>
    )

    fireEvent.click(screen.getByTestId('tc-navbar-trigger'))
    const composer = screen.getByPlaceholderText(/继续追问细节/)
    fireEvent.change(composer, { target: { value: '/admin valid-secret-demo' } })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    await waitFor(() => {
      expect(screen.getAllByText(/Tangly Private Chief of Staff/).length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText(/📊 今日流量与账单/)).toBeInTheDocument()
    })
  })
})
