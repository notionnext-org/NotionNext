import { compressImage, mapImgUrl } from '@/lib/db/notion/mapImage'

describe('mapImage', () => {
  test('compressImage injects width and cache=v2 for Notion attachment proxy URLs', () => {
    const raw =
      'https://www.notion.so/image/attachment%3A123456%3Acover.png?table=block&id=block-1'
    const compressed = compressImage(raw, 800)
    const parsed = new URL(compressed)

    expect(parsed.searchParams.get('width')).toBe('800')
    expect(parsed.searchParams.get('cache')).toBe('v2')
  })

  test('mapImgUrl converts file.notion.so CDN URL and applies width compression without ?t=', () => {
    const block = { id: 'block-1', type: 'image', format: { block_width: 720 } }
    const cdnUrl =
      'https://file.notion.so/f/f/ws-1/space-1/att-1/photo.png?table=block&id=block-1'
    const result = mapImgUrl(cdnUrl, block)
    const parsed = new URL(result)

    expect(parsed.pathname.startsWith('/image/')).toBe(true)
    expect(parsed.searchParams.get('width')).toBe('720')
    expect(parsed.searchParams.get('cache')).toBe('v2')
    expect(parsed.searchParams.get('t')).toBeNull()
  })

  test('mapImgUrl does not append ?t=block.id to normal external images', () => {
    const block = { id: 'block-2', type: 'image' }
    const result = mapImgUrl('https://cdn.example.com/banner.webp', block)

    expect(result).toBe('https://cdn.example.com/banner.webp')
  })
})
