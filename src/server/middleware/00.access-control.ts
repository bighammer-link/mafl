export default defineEventHandler((event) => {
  const config = getActiveAccessControl()
  if (!config.enabled || isAccessControlBypassedByEnv()) {
    return
  }

  const resolved = resolveClientIpFromEvent(event, config.trustProxy)

  // Nitro SSR internal localFetch has no underlying TCP socket remoteAddress;
  // the outer SSR page request has already passed IP validation.
  if (!resolved.socketIp) {
    return
  }

  if (isIpAllowed(resolved.clientIp)) {
    return
  }

  recordBlockedAccess({
    ip: resolved.clientIp,
    path: event.path || event.node?.req?.url || '/',
    method: event.method || event.node?.req?.method || 'GET',
    userAgent: getRequestHeader(event, 'user-agent'),
    action: config.action,
  })

  if (config.action === '403') {
    setResponseStatus(event, 403, 'Forbidden')
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
    return 'Forbidden'
  }

  if (config.action === '404') {
    setResponseStatus(event, 404, 'Not Found')
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
    return 'Not Found'
  }

  // Default action: 'drop'
  // When behind a reverse proxy (e.g. Nginx), send HTTP 444 empty response so
  // Nginx (with proxy_intercept_errors + error_page 444) can silently drop the
  // client connection instead of rendering a 502 Bad Gateway page.
  // When connected directly without a proxy, destroy the raw socket immediately.
  if (resolved.viaProxy) {
    const res = event.node?.res
    if (res && !res.headersSent) {
      res.statusCode = 444
      res.setHeader('Connection', 'close')
      res.setHeader('Content-Length', '0')
      res.end()
    }
    return null
  }

  const res = event.node?.res
  if (res) {
    res.destroy()
  }
  ;(event as any)._handled = true
  return null
})
