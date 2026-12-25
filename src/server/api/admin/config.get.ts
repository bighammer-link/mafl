export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)
  return await readEditableConfig()
})
