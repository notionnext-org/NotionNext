import { handleSyncRequest } from '../../../lib/copilot/handlers/sync.js'

export const onRequest = ({ request, env }) => handleSyncRequest(request, env)
