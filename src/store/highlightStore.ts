import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { newId } from '../domain/id'
import type { HighlightRule } from '../domain/highlight'
import { DEFAULT_HIGHLIGHT_RULES } from '../domain/highlightDefaults'

interface HighlightState {
  rules: HighlightRule[]
  selectedId: string
  select: (id: string) => void
  patch: (id: string, patch: Partial<HighlightRule>) => void
  toggle: (id: string) => void
  add: () => void
}

export const DEFAULT_SELECTED_RULE_ID = 'destructive'
const CUSTOM_GROUP = 'Personalizados'

export const useHighlightStore = create<HighlightState>()(
  persist(
    (set) => ({
      rules: DEFAULT_HIGHLIGHT_RULES,
      selectedId: DEFAULT_SELECTED_RULE_ID,

      select: (selectedId) => set({ selectedId }),

      patch: (id, patch) =>
        set((state) => ({ rules: state.rules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)) })),

      toggle: (id) =>
        set((state) => ({ rules: state.rules.map((rule) => (rule.id === id ? { ...rule, isEnabled: !rule.isEnabled } : rule)) })),

      add: () =>
        set((state) => {
          const customCount = state.rules.filter((rule) => rule.group === CUSTOM_GROUP).length
          const rule: HighlightRule = {
            id: newId(),
            group: CUSTOM_GROUP,
            name: `Destaque ${customCount + 1}`,
            pattern: 'texto',
            sample: 'texto',
            colorKey: 'blue',
            background: 'none',
            isBold: false,
            isUnderline: false,
            animation: 'none',
            isEnabled: true,
          }
          return { rules: [...state.rules, rule], selectedId: rule.id }
        }),
    }),
    { name: 'terminalien.highlights', partialize: (state) => ({ rules: state.rules }) },
  ),
)
