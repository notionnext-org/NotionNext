import { handleLeadRequest } from '../../../lib/copilot/handlers/lead.js'

export const onRequest = ({ request, env }) => handleLeadRequest(request, env)
