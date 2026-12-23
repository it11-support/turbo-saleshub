'use client'

import { SalesOrder } from '../type'

import { useOrderPortal } from '@/hooks/useOrderPortal'

type OrderDetailResponse = {
  data: SalesOrder
}

export const useSalesOrderDetail = (orderId: string | null, visible: boolean) => {
  const request = useOrderPortal<OrderDetailResponse>(
    visible && orderId ? `requests/${encodeURIComponent(orderId)}` : null
  )

  return {
    order: request.data?.data,
    isLoading: request.isLoading,
    isValidating: request.isValidating,
    error: request.error,
    mutate: request.mutate,
  }
}
