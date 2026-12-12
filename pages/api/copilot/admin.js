import { handleAdminRequest } from '@/lib/copilot/handlers/admin'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleAdminRequest)
