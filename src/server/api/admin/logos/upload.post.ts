export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const parts = await readMultipartFormData(event)
  const filePart = parts?.find((part) => part.name === 'file' && part.data && part.data.length > 0)

  if (!filePart) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No image file provided',
    })
  }

  try {
    return await saveLocalIconBuffer(filePart.data, {
      contentType: filePart.type,
      filenameHint: filePart.filename || 'upload',
    })
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Failed to save uploaded icon',
    })
  }
})
