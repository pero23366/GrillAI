import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchLatestRelease } from '@/api/release'
import {
  DESKTOP_RELEASE,
  resolveRelease,
  type ReleaseResolution,
} from '@/config/download'

export const useReleaseStore = defineStore('release', () => {
  // 首帧先用构建时版本，不等网络；只有检查成功后才替换
  const result = ref<ReleaseResolution>(
    resolveRelease(DESKTOP_RELEASE.version, null),
  )
  const loading = ref(false)
  const checked = ref(false)

  const version = computed(() => result.value.version)
  const url = computed(() => result.value.url)
  const hasUpdate = computed(() => result.value.status === 'newer')

  // 初始 checked=false，避免页面一打开就闪「查不到最新版本」
  const showFallbackNote = computed(
    () => checked.value && result.value.status === 'unavailable',
  )

  let inFlight: Promise<void> | null = null

  /** 进入页面时调用；并发调用共用一次请求，已检查过不重复请求 */
  function ensureLoaded(force = false): Promise<void> {
    if (inFlight) return inFlight
    if (checked.value && !force) return Promise.resolve()

    loading.value = true
    inFlight = fetchLatestRelease(DESKTOP_RELEASE.version)
      .then((next) => {
        result.value = next
        checked.value = true
      })
      .catch(() => {
        // 请求层已经兜底；这里再防一次未来改动不小心抛异常
        result.value = resolveRelease(DESKTOP_RELEASE.version, null)
        checked.value = true
      })
      .finally(() => {
        loading.value = false
        inFlight = null
      })

    return inFlight
  }

  return {
    result,
    loading,
    checked,
    version,
    url,
    hasUpdate,
    showFallbackNote,
    ensureLoaded,
  }
})
