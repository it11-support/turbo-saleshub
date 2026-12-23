'use client'

import useSWR, { type SWRConfiguration } from 'swr'

import { useFetch } from '@/hooks/useFetch'
import type { QueryParams } from '@/lib/api'

const API_URL = process.env.NEXT_PUBLIC_ORDER_PORTAL_API_URL

type IntegrationTokenResponse = {
  token: string
  expiresIn: number
}

export const useOrderPortal = <T>(
  endpoint: string | null,
  params?: QueryParams,
  config?: SWRConfiguration<T, Error>
) => {
  const {
    data: auth,
    error: authError,
    isLoading: isAuthLoading,
    mutate: refreshToken,
  } = useFetch<IntegrationTokenResponse>('order/token', undefined, {
    enabled: Boolean(endpoint),
    refreshInterval: 0,
    revalidateOnFocus: false,
  })

  const query = new URLSearchParams()

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })

  const queryString = query.toString()
  const path = endpoint?.replace(/^\/+/, '')

  const url = path ? `${API_URL}/${path}${queryString ? `?${queryString}` : ''}` : null

  const swr = useSWR<T, Error>(
    url && auth?.token ? (['order-portal', url] as const) : null,

    async ([, requestUrl]: readonly [string, string]) => {
      let token = auth?.token

      if (!token) {
        const refreshed = await refreshToken()
        token = refreshed?.token
      }

      if (!token) {
        throw new Error('Integration token tidak tersedia.')
      }

      const request = (accessToken: string) =>
        fetch(requestUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        })

      let res = await request(token)

      if (res.status === 401) {
        const refreshed = await refreshToken()

        if (refreshed?.token) {
          res = await request(refreshed.token)
        }
      }

      if (!res.ok) {
        throw new Error(`Order Portal error: ${res.status}`)
      }

      return res.json()
    },

    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: false,
      shouldRetryOnError: false,
      dedupingInterval: 2000,
      ...config,
    }
  )

  return {
    ...swr,

    isLoading:
      Boolean(endpoint) && (isAuthLoading || (!auth?.token && !authError) || swr.isLoading),

    error: authError || swr.error,
  }
}
