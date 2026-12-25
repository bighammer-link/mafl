export default defineEventHandler(async (event) => {
  const config = await getConfig()
  const weatherCfg = config?.weather

  if (!weatherCfg?.enabled || weatherCfg.latitude === null || weatherCfg.longitude === null) {
    return { enabled: false }
  }

  try {
    const data = await fetchCurrentWeather(weatherCfg, config?.lang || 'en')
    if (!data) {
      return { enabled: false }
    }
    setHeader(event, 'Cache-Control', 'public, max-age=300')
    return data
  } catch (err) {
    throw createError({
      statusCode: 502,
      statusMessage: err instanceof Error ? err.message : 'Weather fetch failed',
    })
  }
})
