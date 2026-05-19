import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ToastMessage, ToastType } from '@/types'

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<ToastMessage[]>([])
  let counter = 0

  function addToast(type: ToastType, message: string, duration = 3000) {
    const id = `toast-${++counter}`
    toasts.value.push({ id, type, message, duration })

    if (duration > 0) {
      setTimeout(() => removeToast(id), duration)
    }
  }

  function removeToast(id: string) {
    const idx = toasts.value.findIndex(t => t.id === id)
    if (idx > -1) toasts.value.splice(idx, 1)
  }

  function success(message: string) { addToast('success', message) }
  function error(message: string) { addToast('error', message, 5000) }
  function warning(message: string) { addToast('warning', message, 4000) }
  function info(message: string) { addToast('info', message) }

  return { toasts, addToast, removeToast, success, error, warning, info }
})
