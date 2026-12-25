import { z } from 'zod'

const downloadSchema = z.object({
  url: z.string().url(),
  name: z.string().max(64).optional(),
})

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const body = await readBody(event)
  const parsed = downloadSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid image URL',
    })
  }

  try {
    return await downloadAndSaveRemoteIcon(parsed.data.url, parsed.data.name)
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Failed to download icon',
    })
  }
})
