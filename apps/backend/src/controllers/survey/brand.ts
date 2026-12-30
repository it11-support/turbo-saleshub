import prisma from '@/libs/prisma.js'
import type { Request, Response } from 'express'
import { parseId } from './utils.js'

const serializeBrand = (brand: {
  id: bigint
  name: string
  is_active: boolean
  created_at: Date
  updated_at: Date
}) => ({
  ...brand,
  id: brand.id.toString(),
})

const isValidSortOrder = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= 2147483647

const isDuplicateError = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'P2002'

export const getBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.product_survey_brands.findMany({
      where: {
        ...(req.query.active === 'true' ? { is_active: true } : {}),
      },
      orderBy: [
        { created_at: 'desc' },
      ],
    })

    return res.json({
      data: brands.map(serializeBrand),
    })
  } catch (error) {
    console.error('getBrands:', error)

    return res.status(500).json({
      message: 'Failed to fetch survey brands',
    })
  }
}

export const createBrand = async (req: Request, res: Response) => {
  try {
    const {
      name,
      is_active = true,
      sort_order = 0,
    } = req.body ?? {}

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: 'Brand name is required (max 100 characters)',
      })
    }

    if (typeof is_active !== 'boolean') {
      return res.status(400).json({
        message: 'Invalid active status',
      })
    }

    if (!isValidSortOrder(sort_order)) {
      return res.status(400).json({
        message: 'Invalid sort order',
      })
    }

    const brand = await prisma.product_survey_brands.create({
      data: {
        name: name.trim(),
        is_active
      },
    })

    return res.status(201).json({
      message: 'Brand created successfully',
      data: serializeBrand(brand),
    })
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        message: 'Brand name already exists',
      })
    }

    console.error('createBrand:', error)

    return res.status(500).json({
      message: 'Failed to create survey brand',
    })
  }
}

export const updateBrand = async (req: Request, res: Response) => {
  
  try {
    const id = parseId(req.params.id)

    if (!id) {
      return res.status(400).json({
        message: 'Invalid brand ID',
      })
    }

    const { name, is_active, sort_order } = req.body ?? {}

    if (
      name !== undefined &&
      (
        typeof name !== 'string' ||
        !name.trim() ||
        name.trim().length > 100
      )
    ) {
      return res.status(400).json({
        message: 'Invalid brand name',
      })
    }

    if (
      is_active !== undefined &&
      typeof is_active !== 'boolean'
    ) {
      return res.status(400).json({
        message: 'Invalid active status',
      })
    }

    if (
      sort_order !== undefined &&
      !isValidSortOrder(sort_order)
    ) {
      return res.status(400).json({
        message: 'Invalid sort order',
      })
    }

    if (
      name === undefined &&
      is_active === undefined &&
      sort_order === undefined
    ) {
      return res.status(400).json({
        message: 'No fields to update',
      })
    }

    const brand = await prisma.product_survey_brands.update({
      where: { id },
      data: {
        ...(name !== undefined && {
          name: name.trim(),
        }),
        ...(is_active !== undefined && {
          is_active,
        }),
        ...(sort_order !== undefined && {
          sort_order,
        }),
      },
    })

    return res.json({
      message: 'Brand updated successfully',
      data: serializeBrand(brand),
    })
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        message: 'Brand name already exists',
      })
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2025'
    ) {
      return res.status(404).json({
        message: 'Brand not found',
      })
    }

    console.error('updateBrand:', error)

    return res.status(500).json({
      message: 'Failed to update survey brand',
    })
  }
}


export const deleteBrand = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id)

    if (!id) {
      return res.status(400).json({
        message: 'Invalid brand ID',
      })
    }

    await prisma.product_survey_brands.delete({
      where: { id },
    })

    return res.json({
      message: 'Brand deleted successfully',
    })
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error
    ) {
      if (error.code === 'P2003') {
        return res.status(409).json({
          message: 'Brand is already used in surveys. Please deactivate it instead.',
        })
      }

      if (error.code === 'P2025') {
        return res.status(404).json({
          message: 'Brand not found',
        })
      }
    }

    console.error('deleteBrand:', error)

    return res.status(500).json({
      message: 'Failed to delete brand',
    })
  }
}
