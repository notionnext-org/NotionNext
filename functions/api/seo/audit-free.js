import { handleAuditFreeRequest } from '../../../lib/seo/auditFree.js'

export const onRequest = ({ request, env }) => handleAuditFreeRequest(request, env)
