import prisma from '@/libs/prisma.js'
import { AuthenticatedRequest } from '@saleshub-tsm/types'
import type { Request, Response } from 'express'

const parseId = (value: unknown): bigint | null => {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    typeof value !== 'bigint'
  ) {
    return null
  }

  if (
    typeof value === 'number' &&
    !Number.isSafeInteger(value)
  ) {
    return null
  }

  if (!/^\d+$/.test(String(value))) {
    return null
  }

  const id = BigInt(value)

  return id > 0n && id <= 18446744073709551615n
    ? id
    : null
}

const parseDate = (value: unknown): Date | null => {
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

const optionalText = (value: unknown): string | null =>
  typeof value === 'string'
    ? value.trim() || null
    : null

const isValidText = (
  value: unknown,
  maxLength: number
): boolean =>
  value == null ||
  (
    typeof value === 'string' &&
    value.trim().length <= maxLength
  )
interface SurveyVariantInput {
  variant: string | null
  price: number | null
}


interface SurveyItemInput {
  brand_id: bigint
  is_used: boolean
  variants: {
    create: SurveyVariantInput[]
  }
}

export const createSurvey = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = parseId(req.user?.id)

    if (!userId) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const {
      customer_id,
      customer_name,
      segment,
      pic_name,
      contact_number,
      address,
      city,
      survey_date,
      notes,
      items,
    } = req.body ?? {}

    // Validate customer name
    if (
      typeof customer_name !== 'string' ||
      !customer_name.trim() ||
      customer_name.trim().length > 255
    ) {
      return res.status(400).json({
        message: 'Invalid customer name',
      })
    }

    if (!isValidText(segment, 100)) {
      return res.status(400).json({
        message: 'Invalid segment',
      })
    }

    // Validate customer ID
    const customerId =
      customer_id == null
        ? null
        : parseId(customer_id)

    if (customer_id != null && !customerId) {
      return res.status(400).json({
        message: 'Invalid customer ID',
      })
    }

    // Validate customer information
    if (!isValidText(pic_name, 100)) {
      return res.status(400).json({
        message: 'Invalid PIC name',
      })
    }

    if (!isValidText(contact_number, 50)) {
      return res.status(400).json({
        message: 'Invalid contact number',
      })
    }

    if (!isValidText(city, 100)) {
      return res.status(400).json({
        message: 'Invalid city',
      })
    }

    if (
      address != null &&
      (
        typeof address !== 'string' ||
        Buffer.byteLength(address, 'utf8') > 65535
      )
    ) {
      return res.status(400).json({
        message: 'Invalid address',
      })
    }

    if (
      notes != null &&
      (
        typeof notes !== 'string' ||
        Buffer.byteLength(notes, 'utf8') > 65535
      )
    ) {
      return res.status(400).json({
        message: 'Invalid notes',
      })
    }

    // Validate survey date
    const surveyDate = parseDate(survey_date)

    if (!surveyDate) {
      return res.status(400).json({
        message: 'Invalid survey date',
      })
    }

    // Validate survey items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Survey items are required',
      })
    }

    const surveyItems: SurveyItemInput[] = []
    const brandIds = new Set<string>()

    for (const item of items) {
      if (!item || typeof item !== 'object') {
        return res.status(400).json({
          message: 'Invalid survey item',
        })
      }

      const brandId = parseId(item.brand_id)

      if (!brandId) {
        return res.status(400).json({
          message: 'Invalid brand ID',
        })
      }

      const brandKey = brandId.toString()

      if (brandIds.has(brandKey)) {
        return res.status(400).json({
          message: 'Duplicate survey brand',
        })
      }

      if (typeof item.is_used !== 'boolean') {
        return res.status(400).json({
          message: 'Invalid product usage',
        })
      }

      const isUsed = item.is_used
      const variants: SurveyVariantInput[] = []

      // Validate variants only for used products
      if (isUsed) {
        const rawVariants = item.variants ?? []

        if (!Array.isArray(rawVariants)) {
          return res.status(400).json({
            message: 'Invalid product variants',
          })
        }

        for (const entry of rawVariants) {
          if (!entry || typeof entry !== 'object') {
            return res.status(400).json({
              message: 'Invalid product variant',
            })
          }

          if (!isValidText(entry.variant, 255)) {
            return res.status(400).json({
              message: 'Invalid variant name',
            })
          }

          const variant = optionalText(entry.variant)
          const price = entry.price ?? null

          if (
            price !== null &&
            (
              typeof price !== 'number' ||
              !Number.isSafeInteger(price) ||
              price < 0 ||
              price > 99999999999999
            )
          ) {
            return res.status(400).json({
              message: 'Invalid product price',
            })
          }

          // Skip completely empty variant rows
          if (variant === null && price === null) {
            continue
          }

          variants.push({
            variant,
            price,
          })
        }
      }

      brandIds.add(brandKey)

      surveyItems.push({
        brand_id: brandId,
        is_used: isUsed,
        variants: {
          create: variants,
        },
      })
    }

    // Validate existing customer
    if (customerId) {
      const customer = await prisma.customers.findUnique({
        where: {
          id: customerId,
        },
        select: {
          id: true,
        },
      })

      if (!customer) {
        return res.status(404).json({
          message: 'Customer not found',
        })
      }
    }

    // Get active survey brands
    const activeBrands =
      await prisma.product_survey_brands.findMany({
        where: {
          is_active: true,
        },
        select: {
          id: true,
          name: true,
        },
      })

    if (activeBrands.length === 0) {
      return res.status(400).json({
        message: 'No active survey brands available',
      })
    }

    const activeBrandIds = new Set(
      activeBrands.map((brand) => brand.id.toString())
    )

    // Reject inactive or invalid brands
    const invalidBrands = surveyItems.some(
      (item) =>
        !activeBrandIds.has(item.brand_id.toString())
    )

    if (invalidBrands) {
      return res.status(400).json({
        message: 'Survey contains invalid or inactive brands',
      })
    }

    // Ensure all active brands are included
    const missingBrands = activeBrands.filter(
      (brand) => !brandIds.has(brand.id.toString())
    )

    if (missingBrands.length > 0) {
      return res.status(400).json({
        message: `Missing survey brands: ${missingBrands
          .map((brand) => brand.name)
          .join(', ')}`,
      })
    }

    // Save survey, items and variants atomically
    const survey = await prisma.product_surveys.create({
      data: {
        user_id: userId,
        customer_id: customerId,
        customer_name: customer_name.trim(),
        segment: optionalText(segment),
        pic_name: optionalText(pic_name),
        contact_number: optionalText(contact_number),
        address: optionalText(address),
        city: optionalText(city),
        survey_date: surveyDate,
        notes: optionalText(notes),

        items: {
          create: surveyItems,
        },
      },

      select: {
        id: true,
        customer_name: true,
        segment: true,
        city: true,
        survey_date: true,
        created_at: true,
      },
    })

    return res.status(201).json({
      message: 'Survey saved successfully',
      data: {
        ...survey,
        id: survey.id.toString(),
        survey_date: surveyDate.toISOString().slice(0, 10),
      },
    })
  } catch (error) {
    console.error('createSurvey:', error)

    return res.status(500).json({
      message: 'Failed to save survey',
    })
  }
}

export const getSegments = async (
  _req: Request,
  res: Response
) => {
  try {
    const subgroups = await prisma.subgroups.findMany({
      where: {
        customers: {
          some: {}
        }
      },
      select: {
        IndName: true
      }
    })


    const segments = [
      ...new Set(
        subgroups
          .map((segment) => segment.IndName?.trim())
          .filter(Boolean)
      ),
    ]

    return res.json({
      data: segments,
    })
  } catch (error) {
    console.error('getSegments:', error)

    return res.status(500).json({
      message: 'Failed to fetch customer segments',
    })
  }
}
