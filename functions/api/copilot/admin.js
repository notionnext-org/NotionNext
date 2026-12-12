import { handleAdminRequest } from '../../../lib/copilot/handlers/admin.js'

export const onRequest = ({ request, env }) => handleAdminRequest(request, env)
