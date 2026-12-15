import { handleAuditFreeRequest } from '@/lib/seo/auditFree'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleAuditFreeRequest)
