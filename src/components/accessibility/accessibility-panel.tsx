import { useState } from 'react'
import {
  Accessibility,
  Contrast,
  Ear,
  RotateCcw,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import {
  speakText,
  stopSpeaking,
  useAccessibilityStore,
  type FontScale,
} from '@/store/accessibility-store'

export function SpeakButton({ text, label = 'Escuchar' }: { text: string; label?: string }) {
  const [speaking, setSpeaking] = useState(false)

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    const ok = speakText(text)
    if (!ok) {
      toast.error('Tu navegador no soporta lectura en voz alta.')
      return
    }
    setSpeaking(true)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const check = window.setInterval(() => {
        if (!window.speechSynthesis.speaking) {
          setSpeaking(false)
          window.clearInterval(check)
        }
      }, 400)
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={speaking ? 'Detener lectura' : label}
      aria-label={speaking ? 'Detener lectura' : label}
      className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2 py-1 text-xs font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
    >
      {speaking ? <VolumeX className="h-3.5 w-3.5 text-amber-600" /> : <Volume2 className="h-3.5 w-3.5 text-amber-600" />}
      <span className="hidden sm:inline">{speaking ? 'Detener' : label}</span>
    </button>
  )
}

export function AccessibilityButton() {
  const [open, setOpen] = useState(false)
  const [readingPage, setReadingPage] = useState(false)
  const {
    fontScale,
    highContrast,
    readableSpacing,
    reduceMotion,
    visualAlerts,
    setFontScale,
    toggleHighContrast,
    toggleReadableSpacing,
    toggleReduceMotion,
    toggleVisualAlerts,
    reset,
  } = useAccessibilityStore()

  const activeCount =
    (fontScale !== 'normal' ? 1 : 0) +
    (highContrast ? 1 : 0) +
    (readableSpacing ? 1 : 0) +
    (reduceMotion ? 1 : 0) +
    (visualAlerts ? 1 : 0)

  const readCurrentScreen = () => {
    if (readingPage) {
      stopSpeaking()
      setReadingPage(false)
      return
    }
    const mainEl = document.querySelector('main')
    const content = (mainEl?.innerText || document.body.innerText || '').trim().slice(0, 1500)
    if (!content) return
    const ok = speakText(content)
    if (!ok) {
      toast.error('Tu navegador no soporta lectura en voz alta.')
      return
    }
    setReadingPage(true)
    toast.info('Leyendo contenido de la pantalla en voz alta...')
  }

  const scales: Array<{ value: FontScale; label: string }> = [
    { value: 'normal', label: 'Normal (100%)' },
    { value: 'large', label: 'Grande (115%)' },
    { value: 'xlarge', label: 'Extra grande (130%)' },
  ]

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir opciones de accesibilidad"
        title="Accesibilidad (baja visión, lectura por voz, alto contraste)"
        className="relative inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:border-amber-500/50 hover:bg-amber-500/10"
      >
        <Accessibility className="h-4 w-4 text-amber-600" />
        <span className="hidden md:inline">Accesibilidad</span>
        {activeCount > 0 && (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-600 text-[10px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Centro de Accesibilidad (WCAG)"
        subtitle="Adapta la interfaz para baja visión, baja audición, lectura por voz y navegación asistida."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-5">
          {/* Tamaño de texto */}
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-600">
              <Type className="h-4 w-4 text-amber-600" />
              <span>Tamaño de texto (Baja visión)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {scales.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setFontScale(s.value)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all ${
                    fontScale === s.value
                      ? 'border-amber-600 bg-amber-500/15 text-ink-900 ring-2 ring-amber-500/30'
                      : 'border-ink-200 bg-white text-ink-600 hover:bg-ink-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interruptores accesibles */}
          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-ink-200 p-3.5 hover:bg-ink-50">
              <div className="flex items-start gap-3">
                <Contrast className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-ink-900">Alto Contraste (WCAG AAA)</p>
                  <p className="text-xs text-ink-500">Fondo oscuro puro y textos/bordes de máximo contraste.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={highContrast}
                onChange={toggleHighContrast}
                className="h-5 w-5 accent-amber-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-ink-200 p-3.5 hover:bg-ink-50">
              <div className="flex items-start gap-3">
                <Type className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-ink-900">Lectura fácil y espaciado ampliado</p>
                  <p className="text-xs text-ink-500">Aumenta interlineado y espacio entre letras para lectura cómoda.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={readableSpacing}
                onChange={toggleReadableSpacing}
                className="h-5 w-5 accent-amber-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-ink-200 p-3.5 hover:bg-ink-50">
              <div className="flex items-start gap-3">
                <Ear className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-ink-900">Alertas visuales reforzadas (Baja audición)</p>
                  <p className="text-xs text-ink-500">Muestra avisos visuales destacados sin depender de señales sonoras.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={visualAlerts}
                onChange={toggleVisualAlerts}
                className="h-5 w-5 accent-amber-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-ink-200 p-3.5 hover:bg-ink-50">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-ink-900">Reducir animaciones</p>
                  <p className="text-xs text-ink-500">Evita transiciones rápidas y movimientos en pantalla.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={reduceMotion}
                onChange={toggleReduceMotion}
                className="h-5 w-5 accent-amber-600"
              />
            </label>
          </div>

          {/* Lectura en voz alta */}
          <div className="rounded-xl border border-ink-200 bg-ink-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">Lectura en voz alta</p>
                <p className="text-xs text-ink-500">Escucha el contenido de la pantalla actual en español.</p>
              </div>
              <Button type="button" variant={readingPage ? 'danger' : 'primary'} size="sm" onClick={readCurrentScreen}>
                {readingPage ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>{readingPage ? 'Detener lectura' : 'Escuchar pantalla'}</span>
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-ink-100 pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                stopSpeaking()
                setReadingPage(false)
                reset()
                toast.info('Preferencias de accesibilidad restablecidas.')
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restablecer</span>
            </Button>
            <Button type="button" onClick={() => setOpen(false)}>
              Listo
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
