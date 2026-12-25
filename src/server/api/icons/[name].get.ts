export default defineEventHandler(async (event) => {
  const filename = getRouterParam(event, 'name') || ''
  const icon = await readLocalIcon(filename)

  if (!icon) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Icon not found',
    })
  }

  setHeader(event, 'Content-Type', icon.mimeType)
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')

  if (icon.mimeType === 'image/svg+xml') {
    setHeader(event, 'Content-Security-Policy', 'sandbox')
  }

  return icon.buffer
})
