import { z } from 'zod'

const loginBodySchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  if (!await isAdminEnabled()) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin panel is disabled. Set MAFL_ADMIN_PASSWORD environment variable.',
    })
  }

  checkLoginRateLimit(event)

  const body = await readBody(event)
  const parsed = loginBodySchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: '请输入账号和密码',
    })
  }

  if (!await verifyAdminCredentials(parsed.data.username, parsed.data.password)) {
    recordLoginFailure(event)
    throw createError({
      statusCode: 401,
      statusMessage: '账号或密码错误',
    })
  }

  clearLoginFailures(event)
  const creds = await getEffectiveAdminCredentials()
  if (creds) {
    await setAdminSessionCookie(event, creds)
  }

  return {
    authenticated: true,
    username: creds?.username || parsed.data.username,
    credentialSource: creds?.source || 'env',
  }
})
