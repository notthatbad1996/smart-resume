import { useSettingsStore } from "@/store/settings-store"

/**
 * 统一的 "是否已配置 AI" 判断。
 * 所有内联 AI 入口 (要点改写、空板块起草、快速提问) 都通过它判断,
 * 避免各处分别 read settings 造成不一致, 也便于将来扩展 (如多 provider)。
 */
export function useApiKey(): { hasKey: boolean; provider: string } {
  const provider = useSettingsStore((s) => s.provider)
  const key = useSettingsStore((s) => s.apiKeys[s.provider])
  return { hasKey: !!key, provider }
}