import useSWR from 'swr'

import { useFetch } from '@/hooks/useFetch'

type IntegrationTokenResponse = {
  token: string
  expiresIn: number
}

const API_URL = process.env.NEXT_PUBLIC_ORDER_PORTAL_API_URL

export const useOrderPortal = <TResponse>(path: string | null) => {
  const {
    data: auth,
    error: authError,
    isLoading: isAuthLoading,
    mutate: refreshToken,
  } = useFetch<IntegrationTokenResponse>('order/token', undefined, {
    enabled: Boolean(path),
    refreshInterval: 45_000,
    revalidateOnFocus: true,
  })

  const key = path && auth?.token ? ([`${API_URL}/${path}`, auth.token] as const) : null

  const swr = useSWR<TResponse>(key, async ([url, token]) => {
    const request = (accessToken: string) =>
      fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

    let res = await request(token as string)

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
  })

  return {
    ...swr,
    isLoading: isAuthLoading || swr.isLoading,
    error: authError || swr.error,
  }
}
