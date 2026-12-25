const logger = useLogger('bing-scheduler')

let scheduledTimer: ReturnType<typeof setTimeout> | null = null

async function runIfBingEnabled(reason: string): Promise<void> {
  try {
    const config = await getConfig()
    if (config?.appearance?.background?.mode !== 'bing') {
      return
    }
    logger.info(`Running Bing wallpaper sync (${reason})...`)
    await ensureTodayBingWallpaper(false)
  } catch (err) {
    logger.warn(`Bing wallpaper sync (${reason}) failed:`, err)
  }
}

function scheduleNextRun(): void {
  const delayMs = msUntilNextShanghaiMidnight(0, 15)
  scheduledTimer = setTimeout(async () => {
    await runIfBingEnabled('daily 00:15 CST')
    scheduleNextRun()
  }, delayMs)
  if (typeof scheduledTimer.unref === 'function') {
    scheduledTimer.unref()
  }
}

export default defineNitroPlugin(() => {
  // Warm cache shortly after startup if Bing wallpaper is active
  const startupTimer = setTimeout(() => {
    runIfBingEnabled('startup')
  }, 4000)
  if (typeof startupTimer.unref === 'function') {
    startupTimer.unref()
  }

  scheduleNextRun()
})
