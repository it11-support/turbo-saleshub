import jwt from 'jsonwebtoken'

const INTEGRATION_SECRET =
  process.env.SALESHUB_INTEGRATION_SECRET

export type IntegrationScope =
  | 'sap:stock'
  | 'sap:price'
  | 'catalog:read'
  | 'customers:read'
  | 'order:create'
  | 'order:read'
  | 'products:read'

export const generateOrderPortalToken = (
  slpCode: string,
  scope: IntegrationScope[],
): string => {
  if (!INTEGRATION_SECRET) {
    throw new Error('SALESHUB_INTEGRATION_SECRET is not configured')
  }

  const numericSlpCode = Number(slpCode)

  if (!slpCode.trim() || !Number.isSafeInteger(numericSlpCode)) {
    throw new Error('Invalid SlpCode')
  }

  return jwt.sign(
    {
      slpCode: numericSlpCode,
      scope,
    },
    INTEGRATION_SECRET,
    {
      algorithm: 'HS256',
      issuer: 'saleshub',
      audience: 'order-portal',
      subject: String(slpCode),
      expiresIn: '60s',
    },
  )
}
