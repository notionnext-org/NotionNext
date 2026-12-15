import { handleSyncRequest } from '@/lib/copilot/handlers/sync'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleSyncRequest)
