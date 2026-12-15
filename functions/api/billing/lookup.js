import { handleOrderLookupRequest } from '../../../lib/lemonsqueezy/lookup.js'

export const onRequest = ({ request, env }) => handleOrderLookupRequest(request, env)
