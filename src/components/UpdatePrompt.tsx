import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RefreshCw, X } from 'lucide-react'

export function UpdatePrompt() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [updating, setUpdating] = useState(false)
  const reloadingRef = useRef(false)
  const userRequestedUpdateRef = useRef(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return

    let active = true
    let registrationRef: ServiceWorkerRegistration | null = null

    const showWaiting = (worker: ServiceWorker | null) => {
      if (!active || !worker) return
      setWaitingWorker(worker)
      setDismissed(false)
    }

    const handleControllerChange = () => {
      if (!userRequestedUpdateRef.current || reloadingRef.current) return
      reloadingRef.current = true
      window.location.reload()
    }

    const handleUpdateFound = () => {
      const reg = registrationRef
      if (!reg) return
      const newWorker = reg.installing
      if (!newWorker) return

      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          showWaiting(newWorker)
        }
      })
    }

    const checkForUpdate = () => {
      if (!registrationRef) return
      void registrationRef.update().catch(() => {})
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate()
      }
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('online', checkForUpdate)

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (!active) return
        registrationRef = reg

        if (reg.waiting && navigator.serviceWorker.controller) {
          showWaiting(reg.waiting)
        }

        reg.addEventListener('updatefound', handleUpdateFound)
      })
      .catch(() => {})

    return () => {
      active = false
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('online', checkForUpdate)
      if (registrationRef) {
        registrationRef.removeEventListener('updatefound', handleUpdateFound)
      }
    }
  }, [])

  const handleApplyUpdate = () => {
    if (!waitingWorker || updating) return
    setUpdating(true)
    userRequestedUpdateRef.current = true
    waitingWorker.postMessage({ type: 'SKIP_WAITING' })
  }

  const visible = Boolean(waitingWorker) && !dismissed

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          style={{ top: 'calc(var(--safe-top, 0px) + 10px)' }}
          className="fixed left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-full bg-[#10152f]/95 border border-[#7281ff]/45 pl-3.5 pr-1.5 py-1.5 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85)] backdrop-blur-md max-w-[calc(100vw-24px)]"
        >
          <span className="w-2 h-2 rounded-full bg-[#38bdf8] shrink-0" />
          <span className="text-xs font-semibold text-[#f7f8ff] whitespace-nowrap">
            Nueva versión
          </span>
          <button
            type="button"
            onClick={handleApplyUpdate}
            disabled={updating}
            className="inline-flex items-center gap-1 rounded-full hero-gradient px-3 py-1 text-[11px] font-bold text-white whitespace-nowrap active:scale-95 transition disabled:opacity-70"
          >
            <RefreshCw className={`w-3 h-3 ${updating ? 'animate-spin' : ''}`} />
            {updating ? 'Actualizando' : 'Actualizar'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Cerrar aviso de actualización"
            className="w-6 h-6 rounded-full flex items-center justify-center text-[#a7b1d6] hover:text-white hover:bg-white/10 transition shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
