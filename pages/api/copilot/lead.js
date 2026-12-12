import { handleLeadRequest } from '@/lib/copilot/handlers/lead'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleLeadRequest)
