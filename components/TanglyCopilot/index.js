import dynamic from 'next/dynamic'

export { CopilotProvider, isCopilotFeatureEnabled, useCopilot } from './CopilotProvider'

export const CopilotNavbarTrigger = dynamic(
  () => import('./CopilotTriggers').then(mod => mod.CopilotNavbarTrigger),
  { ssr: false }
)

export const CopilotMobileMenuTrigger = dynamic(
  () => import('./CopilotTriggers').then(mod => mod.CopilotMobileMenuTrigger),
  { ssr: false }
)

export const CopilotHeroCommandBar = dynamic(
  () => import('./CopilotTriggers').then(mod => mod.CopilotHeroCommandBar),
  {
    ssr: false,
    loading: () => <div className='my-5 min-h-[108px] w-full rounded-2xl' aria-hidden='true' />
  }
)

export const CopilotDynamicIsland = dynamic(
  () => import('./CopilotTriggers').then(mod => mod.CopilotDynamicIsland),
  { ssr: false }
)

export const CopilotSelectionPopover = dynamic(
  () => import('./CopilotTriggers').then(mod => mod.CopilotSelectionPopover),
  { ssr: false }
)

export const CopilotArticleEndCallout = dynamic(
  () => import('./CopilotTriggers').then(mod => mod.CopilotArticleEndCallout),
  {
    ssr: false,
    loading: () => <div className='my-8 min-h-[168px] w-full rounded-2xl' aria-hidden='true' />
  }
)

export const CopilotWorkspace = dynamic(
  () => import('./CopilotWorkspace').then(mod => mod.CopilotWorkspace),
  { ssr: false }
)
