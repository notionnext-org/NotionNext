import { handleContextChipsRequest } from '@/lib/copilot/handlers/contextChips'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleContextChipsRequest)
