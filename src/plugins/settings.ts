import type { CompleteConfig } from '~/types'

/**
 * @todo create a hot reboot configuration. Receive data from websocket
 */
export default defineNuxtPlugin(async () => {
  const { on } = useWebsocket()
  const route = useRoute()

  on('config:update', () => {
    if (route.path.startsWith('/admin')) {
      return
    }
    reloadNuxtApp({
      force: true,
    })
  })

  const asyncData = await useFetch<CompleteConfig>('/api/settings')
  const { services, ...settings } = asyncData.data.value!

  return {
    provide: { services, settings },
  }
})
