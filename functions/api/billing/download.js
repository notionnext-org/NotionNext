import { handleOrderDownloadRequest } from '../../../lib/lemonsqueezy/lookup.js'

export const onRequest = ({ request, env }) => handleOrderDownloadRequest(request, env)
