import { handleMvpArchitectRequest } from '../../../lib/launchpad/mvpArchitect.js'

export const onRequest = ({ request, env }) => handleMvpArchitectRequest(request, env)
