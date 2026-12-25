export default defineEventHandler(async (event) => {
  const creds = await getEffectiveAdminCredentials()
  const enabled = creds !== null
  const authenticated = enabled ? await isAdminAuthenticated(event) : false

  if (!authenticated || !creds) {
    return {
      enabled,
      authenticated: false,
    }
  }

  return {
    enabled: true,
    authenticated: true,
    username: creds.username,
    credentialSource: creds.source,
    updatedAt: creds.updatedAt,
  }
})
