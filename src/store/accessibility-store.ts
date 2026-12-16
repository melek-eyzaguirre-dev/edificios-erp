import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type FontScale = 'normal' | 'large' | 'xlarge'

interface AccessibilityState {
  fontScale: FontScale
  highContrast: boolean
  readableSpacing: boolean
  reduceMotion: boolean
  visualAlerts: boolean
  setFontScale: (scale: FontScale) => void
  toggleHighContrast: () => void
  toggleReadableSpacing: () => void
  toggleReduceMotion: () => void
  toggleVisualAlerts: () => void
  reset: () => void
}

const FONT_PERCENT: Record<FontScale, string> = {
  normal: '100%',
  large: '115%',
  xlarge: '130%',
}

export function applyAccessibilityClasses(state: Pick<AccessibilityState, 'fontScale' | 'highContrast' | 'readableSpacing' | 'reduceMotion'>) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.style.fontSize = FONT_PERCENT[state.fontScale]
  root.classList.toggle('a11y-high-contrast', state.highContrast)
  root.classList.toggle('a11y-readable', state.readableSpacing)
  root.classList.toggle('a11y-reduce-motion', state.reduceMotion)
}

export function speakText(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'es-CL'
  utterance.rate = 0.96
  window.speechSynthesis.speak(utterance)
  return true
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export const useAccessibilityStore = create<AccessibilityState>()(
  persist(
    (set, get) => ({
      fontScale: 'normal',
      highContrast: false,
      readableSpacing: false,
      reduceMotion: false,
      visualAlerts: false,

      setFontScale: (fontScale) => {
        set({ fontScale })
        applyAccessibilityClasses({ ...get(), fontScale })
      },
      toggleHighContrast: () => {
        const highContrast = !get().highContrast
        set({ highContrast })
        applyAccessibilityClasses({ ...get(), highContrast })
      },
      toggleReadableSpacing: () => {
        const readableSpacing = !get().readableSpacing
        set({ readableSpacing })
        applyAccessibilityClasses({ ...get(), readableSpacing })
      },
      toggleReduceMotion: () => {
        const reduceMotion = !get().reduceMotion
        set({ reduceMotion })
        applyAccessibilityClasses({ ...get(), reduceMotion })
      },
      toggleVisualAlerts: () => {
        set({ visualAlerts: !get().visualAlerts })
      },
      reset: () => {
        const defaults = {
          fontScale: 'normal' as FontScale,
          highContrast: false,
          readableSpacing: false,
          reduceMotion: false,
          visualAlerts: false,
        }
        set(defaults)
        applyAccessibilityClasses(defaults)
      },
    }),
    {
      name: 'smart-communities-a11y',
      onRehydrateStorage: () => (state) => {
        if (state) applyAccessibilityClasses(state)
      },
    },
  ),
)
