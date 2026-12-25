export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const query = getQuery(event)
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  if (!q) {
    return { results: [] }
  }

  const results = await searchCuratedIcons(q)
  return { results }
})
