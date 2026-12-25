export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { meta, buffer } = await ensureTodayBingWallpaper(false)

  if (query.meta === '1' || query.meta === 'true') {
    setHeader(event, 'Cache-Control', 'public, max-age=600')
    return {
      date: meta.date,
      title: meta.title,
      copyright: meta.copyright,
      fetchedAt: meta.fetchedAt,
      imageUrl: `/api/wallpaper/bing?d=${encodeURIComponent(meta.date)}`,
    }
  }

  const etag = `"bing-${meta.date}-${meta.fetchedAt}"`
  if (getRequestHeader(event, 'if-none-match') === etag) {
    setResponseStatus(event, 304)
    return null
  }

  setHeader(event, 'Content-Type', 'image/jpeg')
  setHeader(event, 'ETag', etag)
  if (typeof query.d === 'string' && query.d === meta.date) {
    setHeader(event, 'Cache-Control', 'public, max-age=86400, immutable')
  } else {
    setHeader(event, 'Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400')
  }
  setHeader(event, 'X-Content-Type-Options', 'nosniff')

  return buffer
})
