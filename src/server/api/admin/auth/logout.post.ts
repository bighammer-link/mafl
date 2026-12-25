export default defineEventHandler((event) => {
  clearAdminSessionCookie(event)
  return {
    authenticated: false,
  }
})
