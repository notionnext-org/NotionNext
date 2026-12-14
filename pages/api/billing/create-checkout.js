import { handleCreateCheckoutRequest } from '@/lib/lemonsqueezy/client'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleCreateCheckoutRequest)
