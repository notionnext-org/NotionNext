const constructorSpy = jest.fn()

jest.mock('notion-client', () => ({
  NotionAPI: function NotionAPIStub(options) {
    constructorSpy(options)
    this.getPage = jest.fn()
    this.getBlocks = jest.fn()
    this.getUsers = jest.fn()
  }
}))
jest.mock('@/lib/build/buildEnv', () => ({
  getNotionBuildRateMaxPerMinute: () => 60,
  getNotionBuildRateMinIntervalMs: () => 0,
  logBuildEnvSummary: () => {}
}))

import notionAPI from '@/lib/db/notion/getNotionAPI'

describe('getNotionAPI request headers', () => {
  it('sends a browser-like User-Agent to the Notion API', () => {
    notionAPI.__call('getUsers')

    expect(constructorSpy).toHaveBeenCalledTimes(1)
    const options = constructorSpy.mock.calls[0][0]
    const userAgent = options?.ofetchOptions?.headers?.['user-agent']

    expect(typeof userAgent).toBe('string')
    expect(userAgent).toMatch(/^Mozilla\/5\.0 /)
    expect(userAgent.length).toBeGreaterThan(20)
  })
})
