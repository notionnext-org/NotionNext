import { handleMvpArchitectRequest } from '@/lib/launchpad/mvpArchitect'
import { createNextApiAdapter } from '@/lib/copilot/node/nextAdapter'

export default createNextApiAdapter(handleMvpArchitectRequest)
