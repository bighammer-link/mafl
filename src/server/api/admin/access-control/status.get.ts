export default defineEventHandler(async (event) => {
  await requireAdminAuth(event)

  const query = getQuery(event)
  if (query.refresh === '1' || query.refresh === 'true') {
    await refreshAccessControlDomains()
  }

  const active = getActiveAccessControl()
  const resolved = resolveClientIpFromEvent(event, active.trustProxy)

  return {
    clientIp: resolved.clientIp || '',
    socketIp: resolved.socketIp || '',
    viaProxy: resolved.viaProxy,
    headerSource: resolved.headerSource,
    isLoopback: isLoopbackIp(resolved.clientIp),
    envBypassed: isAccessControlBypassedByEnv(),
    activeEnabled: active.enabled,
    recordBlocked: active.recordBlocked,
    currentAllowed: isIpAllowed(resolved.clientIp),
    resolvedDomains: getResolvedDomainsList(active),
    blockedLogs: getBlockedAccessLogs(),
  }
})
