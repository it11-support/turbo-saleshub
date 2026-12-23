'use client'

import useSWRMutation from 'swr/mutation'

import { useFetch } from '@/hooks/useFetch'

const API_URL = process.env.NEXT_PUBLIC_ORDER_PORTAL_API_URL

type IntegrationTokenResponse = {
  token: string
  expiresIn: number
}

type MutationMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export const useOrderPortalMutation = <TResponse, TPayload>(
  endpoint: string | null,
  method: MutationMethod = 'POST'
) => {
  const {
    data: auth,
    error: authError,
    mutate: refreshToken,
  } = useFetch<IntegrationTokenResponse>('order/token', undefined, {
    enabled: Boolean(endpoint),
    refreshInterval: 0,
    revalidateOnFocus: false,
  })

  const path = endpoint?.replace(/^\/+/, '')
  const url = path && API_URL ? `${API_URL}/${path}` : null

  const mutation = useSWRMutation<TResponse, Error, string | null, TPayload>(
    url,

    async (requestUrl, { arg }) => {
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
          method,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(arg),
        })

      let res = await request(token)

      // Refresh token jika expired.
      if (res.status === 401) {
        const refreshed = await refreshToken()

        if (refreshed?.token) {
          res = await request(refreshed.token)
        }
      }

      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || `Order Portal error: ${res.status}`)
      }

      return data as TResponse
    },

    {
      throwOnError: true,
      revalidate: false,
    }
  )

  return {
    ...mutation,
    error: mutation.error || authError,
  }
}
