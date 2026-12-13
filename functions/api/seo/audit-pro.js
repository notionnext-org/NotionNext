import { handleAuditProRequest } from '../../../lib/seo/auditPro.js'

export const onRequest = ({ request, env }) => handleAuditProRequest(request, env)
