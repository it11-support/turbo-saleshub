import { Router } from 'express'


import { authMiddleware } from '../middlewares/index.js';
import { createBrand, deleteBrand, getBrands, updateBrand } from '@/controllers/survey/brand.js';
import { createSurvey, getSegments } from '@/controllers/survey/survey.js';
import { getSurveyDetail, getSurveys } from '@/controllers/survey/list-detail.js';
import { exportSurveys } from '@/controllers/survey/export.js';

const router = Router()

router.use(authMiddleware)

router.get('/brands', getBrands)
router.post('/brands', createBrand)
router.patch('/brands/:id', updateBrand)
router.delete('/brands/:id', deleteBrand)

router.get('/', getSurveys)
router.get('/export', exportSurveys)
router.post('/', createSurvey)
router.get('/segments', getSegments)
router.get('/:id', getSurveyDetail)



export default router
