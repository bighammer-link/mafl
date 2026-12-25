import { z } from 'zod'

const deleteSchema = z.object({
  filename: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const body = await readBody(event)
  const parsed = deleteSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Filename is required',
    })
  }

  const deleted = await deleteLocalIcon(parsed.data.filename)
  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Icon not found',
    })
  }

  return { ok: true }
})
