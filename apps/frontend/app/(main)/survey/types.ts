export interface SurveyUser {
  id: string
  name: string
}

export interface Survey {
  id: string
  user_id: string
  customer_id: string | null
  customer_name: string
  segment: string | null
  pic_name: string | null
  contact_number: string | null
  city: string | null
  survey_date: string
  created_at: string
  user: SurveyUser
  total_brands: number
  used_brands: number
}

export interface SurveyVariant {
  id: string
  variant: string | null
  price: number | null
}

export interface SurveyItem {
  id: string
  brand_id: string
  is_used: boolean
  brand: {
    id: string
    name: string
  }
  variants: SurveyVariant[]
}

export interface SurveyDetail extends Omit<Survey, 'total_brands' | 'used_brands'> {
  address: string | null
  notes: string | null
  updated_at: string
  items: SurveyItem[]
}

export interface SurveyResponse {
  data: {
    items: Survey[]
    total: number
    page: number
    per_page: number
    last_page: number
    users: SurveyUser[]
  }
}
