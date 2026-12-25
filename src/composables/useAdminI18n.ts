export type AdminLang = 'en' | 'zh'

const STORAGE_KEY = 'mafl_admin_lang'

export function useAdminI18n() {
  const adminLang = useState<AdminLang>('mafl_admin_lang', () => 'en')
  const initialized = useState<boolean>('mafl_admin_lang_init', () => false)

  if (import.meta.client && !initialized.value) {
    initialized.value = true
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === 'en' || saved === 'zh') {
        adminLang.value = saved
      }
    } catch {
      // ignore storage errors
    }
  }

  const isZh = computed(() => adminLang.value === 'zh')

  function setAdminLang(lang: AdminLang) {
    adminLang.value = lang
    if (import.meta.client) {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang)
      } catch {
        // ignore storage errors
      }
    }
  }

  function toggleAdminLang() {
    setAdminLang(adminLang.value === 'zh' ? 'en' : 'zh')
  }

  function t(en: string, zh: string): string {
    return adminLang.value === 'zh' ? zh : en
  }

  return {
    adminLang,
    isZh,
    setAdminLang,
    toggleAdminLang,
    t,
  }
}
