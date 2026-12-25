export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const query = getQuery(event)
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  const rawSource = typeof query.source === 'string' ? query.source : 'all'
  const source = (rawSource === 'duckduckgo' || rawSource === 'brave') ? rawSource : 'all'

  if (!q) {
    return { results: [] }
  }

  return await searchWebLogos(q, source)
})
