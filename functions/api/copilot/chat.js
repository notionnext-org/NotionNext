import { handleChatRequest } from '../../../lib/copilot/handlers/chat.js'

export const onRequest = ({ request, env }) => handleChatRequest(request, env)
