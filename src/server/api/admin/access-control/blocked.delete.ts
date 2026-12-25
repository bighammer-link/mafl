export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)
  clearBlockedAccessLogs()
  return { ok: true }
})
