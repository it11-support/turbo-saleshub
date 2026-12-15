'use client'

import { Toast, ToastMessage } from 'primereact/toast'
import React, { createContext, useCallback, useContext, useRef } from 'react'

interface ToastContextValue {
  showToast: (options: ToastMessage) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const toastRef = useRef<Toast>(null)

  const showToast = useCallback((options: ToastMessage) => {
    toastRef.current?.show({
      life: 5000,
      ...options,
    })
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      <Toast ref={toastRef} position="top-right" baseZIndex={9999} appendTo="self" />
      {children}
    </ToastContext.Provider>
  )
}

export const useGlobalToast = () => {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useGlobalToast must be used within ToastProvider')
  }

  return context
}
