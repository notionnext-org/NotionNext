import { handleCreateCheckoutRequest } from '../../../lib/lemonsqueezy/client.js'

export const onRequest = ({ request, env }) => handleCreateCheckoutRequest(request, env)
