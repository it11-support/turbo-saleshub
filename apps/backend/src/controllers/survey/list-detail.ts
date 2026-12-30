import { product_surveysWhereInput } from "@/generated/prisma/models.js"
import prisma from "@/libs/prisma.js"
import { AuthenticatedRequest } from "@saleshub-tsm/types"
import { Response } from "express"
import { getSurveyActor, parseDate, parseId } from "./utils.js"

export const getSurveys = async (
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

    const { search, user_id, date_from, date_to } = req.query

    const page = Math.max(
      1,
      parseInt(String(req.query.page ?? 1), 10) || 1
    )

    const perPage = Math.min(
      100,
      Math.max(
        1,
        parseInt(String(req.query.per_page ?? 20), 10) || 20
      )
    )

    const where: product_surveysWhereInput = {}

    // User access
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
      where.user_id = actor.userId
    }

    // Search
    if (typeof search === 'string' && search.trim()) {
      const keyword = search.trim()

      where.OR = [
        {
          customer_name: {
            contains: keyword,
          },
        },
        {
          pic_name: {
            contains: keyword,
          },
        },
        {
          city: {
            contains: keyword,
          },
        },
        {
          segment: {
            contains: keyword,
          },
        },
      ]
    }

    // Date filters
    const dateFrom =
      date_from == null ? null : parseDate(date_from)

    const dateTo =
      date_to == null ? null : parseDate(date_to)

    if (
      (date_from != null && !dateFrom) ||
      (date_to != null && !dateTo)
    ) {
      return res.status(400).json({
        message: 'Invalid date range',
      })
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      return res.status(400).json({
        message: 'Invalid date range',
      })
    }

    if (dateFrom || dateTo) {
      where.survey_date = {
        ...(dateFrom ? { gte: dateFrom } : {}),
        ...(dateTo ? { lte: dateTo } : {}),
      }
    }

    // Fetch surveys, total and user options
    const [surveys, total, users] = await Promise.all([
      prisma.product_surveys.findMany({
        where,

        select: {
          id: true,
          user_id: true,
          customer_id: true,
          customer_name: true,
          segment: true,
          pic_name: true,
          contact_number: true,
          city: true,
          survey_date: true,
          created_at: true,

          user: {
            select: {
              id: true,
              name: true,
            },
          },

          items: {
            select: {
              is_used: true,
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

        skip: (page - 1) * perPage,
        take: perPage,
      }),

      prisma.product_surveys.count({
        where,
      }),

      // User options for admin
      actor.isAdmin
        ? prisma.users.findMany({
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
        : Promise.resolve([]),
    ])

    // Serialize survey items
    const items = surveys.map((survey) => {
      const { items, user, ...data } = survey

      return {
        ...data,

        id: survey.id.toString(),
        user_id: survey.user_id.toString(),
        customer_id:
          survey.customer_id?.toString() ?? null,

        survey_date: new Date(survey.survey_date)
          .toISOString()
          .slice(0, 10),

        user: {
          id: user.id.toString(),
          name: user.name,
        },

        total_brands: items.length,

        used_brands: items.filter(
          (item) => item.is_used
        ).length,
      }
    })

    return res.json({
      data: {
        items,
        total,
        page,
        per_page: perPage,
        last_page: Math.ceil(total / perPage),

        users: users.map((user) => ({
          id: user.id.toString(),
          name: user.name,
        })),
      },
    })
  } catch (error) {
    console.error('getSurveys:', error)

    return res.status(500).json({
      message: 'Failed to fetch surveys',
    })
  }
}


export const getSurveyDetail = async (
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

    const surveyId = parseId(req.params.id)

    if (!surveyId) {
      return res.status(400).json({
        message: 'Invalid survey ID',
      })
    }

    const survey = await prisma.product_surveys.findFirst({
      where: {
        id: surveyId,
        ...(!actor.isAdmin
          ? { user_id: actor.userId }
          : {}),
      },

      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },

        items: {
          include: {
            brand: {
              select: {
                id: true,
                name: true,
              },
            },

            variants: {
              orderBy: {
                id: 'asc',
              },
            },
          },

          orderBy: {
            brand: {
              name: 'asc',
            },
          },
        },
      },
    })

    if (!survey) {
      return res.status(404).json({
        message: 'Survey not found',
      })
    }

    return res.json({
      data: {
        ...survey,

        id: survey.id.toString(),
        user_id: survey.user_id.toString(),
        customer_id: survey.customer_id?.toString() ?? null,

        survey_date: new Date(survey.survey_date)
          .toISOString()
          .slice(0, 10),

        user: {
          id: survey.user.id.toString(),
          name: survey.user.name,
        },

        items: survey.items.map((item) => ({
          id: item.id.toString(),
          brand_id: item.brand_id.toString(),
          is_used: item.is_used,

          brand: {
            id: item.brand.id.toString(),
            name: item.brand.name,
          },

          variants: item.variants.map((variant) => ({
            id: variant.id.toString(),
            variant: variant.variant,
            price:
              variant.price == null
                ? null
                : Number(variant.price),
          })),
        })),
      },
    })
  } catch (error) {
    console.error('getSurveyDetail:', error)

    return res.status(500).json({
      message: 'Failed to fetch survey detail',
    })
  }
}
