import { handleWebhookRequest } from '../../../lib/lemonsqueezy/webhook.js'

export const onRequest = ({ request, env }) => handleWebhookRequest(request, env)
