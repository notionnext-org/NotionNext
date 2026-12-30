import { handleChatRequest } from '@/lib/copilot/handlers/chat'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleChatRequest)
