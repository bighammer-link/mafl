import { z } from 'zod'

const credentialsBodySchema = z.object({
  currentPassword: z.string().min(1),
  newUsername: z.string().trim().min(2).max(32),
  newPassword: z.string().max(128).optional().default(''),
})

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)
  checkLoginRateLimit(event)

  const body = await readBody(event)
  const parsed = credentialsBodySchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: '请输入有效的当前密码与新账号信息',
    })
  }

  try {
    const updated = await updateAdminCredentials(parsed.data)
    clearLoginFailures(event)
    await setAdminSessionCookie(event, updated)

    return {
      ok: true,
      username: updated.username,
      credentialSource: updated.source,
      updatedAt: updated.updatedAt,
    }
  } catch (err: any) {
    if (err?.statusCode === 401) {
      recordLoginFailure(event)
    }
    throw err
  }
})
