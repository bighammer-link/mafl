const logger = useLogger('websocket')

const connectedPeers = new Set<any>()
let watcherRegistered = false

function getPeerHeader(peer: any, name: string): string | undefined {
  const headers = peer?.request?.headers || peer?.headers
  if (!headers) {
    return undefined
  }
  if (typeof headers.get === 'function') {
    return headers.get(name) || undefined
  }
  const val = headers[name] ?? headers[name.toLowerCase()]
  return Array.isArray(val) ? val[0] : (typeof val === 'string' ? val : undefined)
}

function getPeerRemoteAddress(peer: any): string | undefined {
  return peer?.remoteAddress
    || peer?.ctx?.node?.req?.socket?.remoteAddress
    || peer?.request?.socket?.remoteAddress
    || undefined
}

function getPeerLabel(peer: any): string {
  const id = typeof peer?.id === 'string' ? peer.id.slice(0, 8) : 'peer'
  const ip = getPeerHeader(peer, 'x-real-ip') || getPeerRemoteAddress(peer) || 'unknown'
  return `${id}@${ip}`
}

async function ensureConfigWatcher(): Promise<void> {
  if (watcherRegistered) {
    return
  }
  watcherRegistered = true
  try {
    const storage = useStorage('data')
    await storage.watch(async (_, key) => {
      if (key !== `data:${configFileName}`) {
        return
      }

      await runTask('config:update')
      for (const peer of connectedPeers) {
        try {
          peer.send({ event: 'config:update' })
        } catch {
          connectedPeers.delete(peer)
        }
      }
    })
  } catch (err) {
    watcherRegistered = false
    logger.warn('Failed to register config watcher:', err)
  }
}

export default defineWebSocketHandler({
  async open(peer) {
    const ac = getActiveAccessControl()
    if (ac.enabled && !isAccessControlBypassedByEnv()) {
      const resolved = resolveClientIpFromHeaders(
        getPeerRemoteAddress(peer),
        (name) => getPeerHeader(peer, name),
        ac.trustProxy,
      )
      if (resolved.socketIp && !isIpAllowed(resolved.clientIp)) {
        recordBlockedAccess({
          ip: resolved.clientIp,
          path: '/api/websocket',
          method: 'WS',
          userAgent: getPeerHeader(peer, 'user-agent'),
          action: 'ws-close',
        })
        peer.close(1008, 'Forbidden')
        return
      }
    }

    connectedPeers.add(peer)
    logger.info(`Peer connected (${getPeerLabel(peer)}, active=${connectedPeers.size})`)
    await ensureConfigWatcher()
  },
  async message(peer, message) {
    try {
      const raw = typeof message === 'string' ? message : message?.text?.() || String(message)
      const { event } = JSON.parse(raw)
      if (event === 'ping') {
        peer.send({ event: 'pong' })
      }
    } catch {
      // Ignore malformed websocket frames
    }
  },
  async close(peer) {
    connectedPeers.delete(peer)
    logger.info(`Peer disconnected (${getPeerLabel(peer)}, active=${connectedPeers.size})`)
  },
})
