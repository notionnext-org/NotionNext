import { handleOrderDownloadRequest } from '@/lib/lemonsqueezy/lookup'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleOrderDownloadRequest)
