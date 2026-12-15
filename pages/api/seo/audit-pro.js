import { handleAuditProRequest } from '@/lib/seo/auditPro'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleAuditProRequest)
