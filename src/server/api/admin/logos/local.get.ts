export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)
  const icons = await listLocalIcons()
  return { icons }
})
