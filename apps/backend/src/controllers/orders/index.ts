import { generateOrderPortalToken } from '@/utils/orderPortalToken.js'
import { AuthenticatedRequest } from '@saleshub-tsm/types'
import type { Response } from 'express'


export const getOrderPortalToken = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({
      message: 'Unauthorized',
    })
    return
  }

  const rawSlpCode = req.user.sales_person?.SlpCode

  if (rawSlpCode == null || String(rawSlpCode).trim() === '') {
    res.status(403).json({
      message: 'Invalid SlpCode',
    })
    return
  }

  const slpCode = String(rawSlpCode)


  const token = generateOrderPortalToken(slpCode, [
    'customers:read',
    'products:read',
    'sap:stock',
    'sap:price',
    'order:create',
    'order:read'
  ])

  res.setHeader('Cache-Control', 'no-store')

  res.status(200).json({
    token,
    expiresIn: 60,
  })
}
