import { ZodError } from 'zod'
import type { EditableConfig } from '~/server/utils/adminConfig'

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const body = await readBody<EditableConfig & { forceSave?: boolean }>(event)
  if (!body || typeof body !== 'object') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid config payload',
    })
  }

  // Self-lockout guard: prevent enabling IP allowlist when the admin's own current IP is not covered
  if (body.accessControl?.enabled && !body.forceSave && !isAccessControlBypassedByEnv()) {
    const trustProxy = body.accessControl.trustProxy !== false
    const resolved = resolveClientIpFromEvent(event, trustProxy)
    if (resolved.clientIp && !isLoopbackIp(resolved.clientIp)) {
      const check = await evaluateCandidateAccessControl(body.accessControl, resolved.clientIp)
      if (!check.allowed) {
        throw createError({
          statusCode: 400,
          statusMessage: `防自锁保护：你当前的访问 IP (${resolved.clientIp}) 不在新白名单中，请先将其加入白名单再开启！`,
        })
      }
    }
  }

  try {
    const result = await writeEditableConfig(body)
    return {
      ok: true,
      rawYaml: result.rawYaml,
    }
  } catch (error) {
    if (error instanceof ZodError) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Config validation failed',
        data: error.flatten(),
      })
    }
    throw createError({
      statusCode: 500,
      statusMessage: error instanceof Error ? error.message : 'Failed to save config',
    })
  }
})
