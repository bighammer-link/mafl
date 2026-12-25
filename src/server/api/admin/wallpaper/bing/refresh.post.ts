export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  try {
    const { meta } = await ensureTodayBingWallpaper(true)
    return {
      ok: true,
      date: meta.date,
      title: meta.title,
      copyright: meta.copyright,
      fetchedAt: meta.fetchedAt,
      imageUrl: `/api/wallpaper/bing?d=${encodeURIComponent(meta.date)}&t=${meta.fetchedAt}`,
    }
  } catch (err) {
    throw createError({
      statusCode: 502,
      statusMessage: err instanceof Error ? `拉取 Bing 壁纸失败：${err.message}` : '拉取 Bing 壁纸失败',
    })
  }
})
