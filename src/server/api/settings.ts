import type { CompleteConfig } from '~/types'

export default defineEventHandler(async () => {
  const storage = useStorage('main')
  const config = await storage.getItem<CompleteConfig>('config')

  if (!config) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Bad loading config',
    })
  }

  const safeConfig = extractSafelyConfig(config)
  safeConfig.adminEnabled = await isAdminEnabled()

  if (safeConfig.appearance?.background?.mode === 'bing') {
    const today = getShanghaiDateKey()
    const cached = await getCachedBingMeta()
    safeConfig.bingMeta = cached && cached.date === today
      ? {
          date: cached.date,
          title: cached.title,
          copyright: cached.copyright,
        }
      : {
          date: today,
          title: cached?.title || '',
          copyright: cached?.copyright || '',
        }
  }

  return safeConfig
})
