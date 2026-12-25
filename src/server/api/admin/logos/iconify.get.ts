export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const query = getQuery(event)
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  if (!q) {
    return { icons: [] }
  }

  try {
    const icons = await searchIconifyIcons(q)
    return { icons }
  } catch {
    return { icons: [], error: 'Iconify 搜索请求失败，请检查网络连接。' }
  }
})
