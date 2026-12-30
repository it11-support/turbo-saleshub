import { AuthenticatedRequest } from "@saleshub-tsm/types"

export const parseId = (value: unknown): bigint | null => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null
  }

  const id = BigInt(value)

  return id > 0n && id <= 18446744073709551615n ? id : null
}

export const parseDate = (value: unknown): Date | null => {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null
  }

  return date
}

export const getSurveyActor = (req: AuthenticatedRequest) => {
  const user = req.user

  if (!user?.id) return null

  return {
    userId: BigInt(user.id),
    isAdmin: user.role === 'admin' || user.role === 'superadmin',
    isSales: user.role === 'sales',
  }
}
