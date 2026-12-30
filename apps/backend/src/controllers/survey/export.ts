import type { Response } from 'express'
import type { Prisma } from '@/generated/prisma/client.js'
import { AuthenticatedRequest } from '@saleshub-tsm/types'
import prisma from '@/libs/prisma.js'

// Gunakan import AuthenticatedRequest yang sama
// seperti pada controller survey.ts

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

  if (!/^\d+$/.test(String(value))) return null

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

const getSurveyActor = (req: AuthenticatedRequest) => {
  const userId = parseId(req.user?.id)

  if (!userId) return null

  const role = req.user?.role

  return {
    userId,
    isAdmin: role === 'admin' || role === 'superadmin',
    isSales: role === 'sales',
  }
}

const normalizeText = (value: string | null) => {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

// Get users for export filter
export const getSurveyUsers = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const actor = getSurveyActor(req)

    if (!actor) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    if (!actor.isAdmin) {
      return res.status(403).json({
        message: 'Forbidden',
      })
    }

    const users = await prisma.users.findMany({
      where: {
        product_surveys: {
          some: {},
        },
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    })

    return res.json({
      data: users.map((user) => ({
        id: user.id.toString(),
        name: user.name,
      })),
    })
  } catch (error) {
    console.error('getSurveyUsers:', error)

    return res.status(500).json({
      message: 'Failed to fetch survey users',
    })
  }
}

// Export survey data
export const exportSurveys = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const actor = getSurveyActor(req)

    if (!actor) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    if (!actor.isAdmin && !actor.isSales) {
      return res.status(403).json({
        message: 'Forbidden',
      })
    }

    const {
      user_id,
      date_from,
      date_to,
    } = req.query

    // Validate date range
    const dateFrom = parseDate(date_from)
    const dateTo = parseDate(date_to)

    if (!dateFrom || !dateTo) {
      return res.status(400).json({
        message: 'Start date and end date are required',
      })
    }

    if (dateFrom > dateTo) {
      return res.status(400).json({
        message: 'Start date cannot be after end date',
      })
    }

    const where: Prisma.product_surveysWhereInput = {
      survey_date: {
        gte: dateFrom,
        lte: dateTo,
      },
    }

    // Admin can filter by user
    if (actor.isAdmin) {
      if (user_id != null && user_id !== '') {
        const selectedUserId = parseId(user_id)

        if (!selectedUserId) {
          return res.status(400).json({
            message: 'Invalid user ID',
          })
        }

        where.user_id = selectedUserId
      }
    } else {
      // Sales can only export their own surveys
      where.user_id = actor.userId
    }

    // Get surveys and master brands
    const [surveys, brands] = await Promise.all([
      prisma.product_surveys.findMany({
        where,

        select: {
          id: true,
          user_id: true,
          customer_id: true,
          customer_name: true,
          address: true,
          segment: true,
          city: true,
          pic_name: true,
          contact_number: true,
          survey_date: true,
          notes: true,

          user: {
            select: {
              id: true,
              name: true,
            },
          },

          items: {
            select: {
              brand_id: true,
              is_used: true,

              variants: {
                select: {
                  variant: true,
                  price: true,
                },
                orderBy: {
                  id: 'asc',
                },
              },
            },
          },
        },

        orderBy: [
          {
            survey_date: 'desc',
          },
          {
            id: 'desc',
          },
        ],
      }),

      prisma.product_survey_brands.findMany({
        select: {
          id: true,
          name: true,
          is_active: true,
        },
        orderBy: {
          name: 'asc',
        },
      }),
    ])

    // Keep only the latest survey per customer
    const customerKeys = new Set<string>()

    const latestSurveys = surveys.filter((survey) => {
      const customerKey = survey.customer_id != null
        ? `customer:${survey.customer_id.toString()}`
        : JSON.stringify([
          'manual',
          normalizeText(survey.customer_name),
          normalizeText(survey.city),
        ])

      if (customerKeys.has(customerKey)) {
        return false
      }

      customerKeys.add(customerKey)

      return true
    })

    // Include active brands and historical brands
    // used in the exported surveys
    const surveyedBrandIds = new Set(
      latestSurveys.flatMap((survey) =>
        survey.items.map((item) =>
          item.brand_id.toString()
        )
      )
    )

    const exportBrands = brands
      .filter(
        (brand) =>
          brand.is_active ||
          surveyedBrandIds.has(brand.id.toString())
      )
      .map((brand) => ({
        id: brand.id.toString(),
        name: brand.name,
      }))

    // Serialize survey data
    const items = latestSurveys.map((survey) => ({
      id: survey.id.toString(),
      user_id: survey.user_id.toString(),
      customer_id: survey.customer_id?.toString() ?? null,

      customer_name: survey.customer_name,
      address: survey.address,
      segment: survey.segment,
      city: survey.city,
      pic_name: survey.pic_name,
      contact_number: survey.contact_number,
      notes: survey.notes,

      survey_date: new Date(survey.survey_date)
        .toISOString()
        .slice(0, 10),

      user: {
        id: survey.user.id.toString(),
        name: survey.user.name,
      },

      items: survey.items.map((item) => ({
        brand_id: item.brand_id.toString(),
        is_used: item.is_used,

        variants: item.variants.map((variant) => ({
          variant: variant.variant,
          price:
            variant.price == null
              ? null
              : Number(variant.price),
        })),
      })),
    }))

    // Sort report by customer name
    items.sort((a, b) =>
      a.customer_name.localeCompare(b.customer_name)
    )

    return res.json({
      data: {
        brands: exportBrands,
        items,
        total: items.length,
      },
    })
  } catch (error) {
    console.error('exportSurveys:', error)

    return res.status(500).json({
      message: 'Failed to export surveys',
    })
  }
}
