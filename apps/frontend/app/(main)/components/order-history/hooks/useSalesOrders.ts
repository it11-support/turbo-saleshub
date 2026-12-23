'use client'

import { OrderFilters, OrderListResponse } from '../type'

import { useOrderPortal } from '@/hooks/useOrderPortal'

export const useSalesOrders = (filters: OrderFilters) => {
  const request = useOrderPortal<OrderListResponse>(
    'requests',
    {
      kind: 'order',
      page: filters.page,
      limit: filters.limit,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      status: filters.status === 'all' ? undefined : filters.status,
    },
    {
      keepPreviousData: false,
    }
  )

  const orders = request.data?.data ?? []
  const pagination = request.data?.pagination
  const stats = request.data?.stats ?? {}

  const totalOrders = Object.values(stats).reduce((total, count) => total + (count ?? 0), 0)

  return {
    orders,
    pagination,
    stats,
    totalOrders,
    isLoading: request.isLoading,
    isValidating: request.isValidating,
    error: request.error,
    mutate: request.mutate,
  }
}
