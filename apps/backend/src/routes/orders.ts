import { getOrderPortalToken } from '@/controllers/orders/index.js'
import { authMiddleware } from '@/middlewares/auth.middleware.js'
import { Router } from 'express'



const router = Router()

router.get(
  '/token',
  authMiddleware,
  getOrderPortalToken,
)

export default router
