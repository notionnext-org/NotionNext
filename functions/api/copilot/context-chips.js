import { handleContextChipsRequest } from '../../../lib/copilot/handlers/contextChips.js'

export const onRequest = ({ request, env }) => handleContextChipsRequest(request, env)
