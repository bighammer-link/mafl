export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const query = getQuery(event)
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  const lang = typeof query.lang === 'string' ? query.lang.trim() : 'en'
  if (!q) {
    return { results: [] }
  }

  try {
    const results = await searchWeatherLocations(q, lang)
    return { results }
  } catch (err) {
    throw createError({
      statusCode: 502,
      statusMessage: err instanceof Error ? err.message : 'Location search failed',
    })
  }
})
