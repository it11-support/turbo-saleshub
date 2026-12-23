export type OrderStatus = 'draft' | 'pending' | 'processing' | 'invoiced' | 'cancelled'

export type OrderStatusFilter = 'all' | OrderStatus

export type OrderItem = {
  qty: number
  price?: number | null
  lineTotal?: number | null
  discountApplied?: number | null
  currency?: string | null

  product: {
    itemCode: string
    itemName: string
    salesUnit: string | null
    vatRate?: string | number | null
    vatGroup?: string | null
    productCategory?: string | null
  }
}

export type SapInvoiceItem = {
  docEntry: number
  docNum: number
  lineNum: number
  itemCode: string | null
  itemName: string | null
  qty: number
  unit: string | null
  price: number | null
  netPrice?: number | null
  discountApplied: number | null
  lineTotal: number | null
  vatRate?: number | string | null
  vatGroup?: string | null
  vatAmount?: number | null
}

export type SapOrder = {
  companyId: number | null
  docEntry: number
  docNum: number
  docStatus: string
  canceled: boolean
  syncedAt: string | null
  status: string
}

export type OrderInvoice = {
  docNum: number
  docDate: string
  canceled: string
  docEntry: number
  docTotal: number
  docStatus: string
  items?: SapInvoiceItem[]
}

export type SalesOrder = {
  id: string
  kind: 'order'
  userId: string
  userName: string
  company: string
  cardCode: string
  phone: string | null
  salesName: string | null
  items: OrderItem[]
  status: OrderStatus
  source: 'sales' | 'customer' | 'sap'
  createdByName: string | null
  priceBasis: string | null
  sap: SapOrder | null
  invoices: OrderInvoice[]
  createdAt: string
  updatedAt: string
  notes: string
  salesNotes: string
}

export type OrderPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export type OrderStats = Partial<Record<OrderStatus, number>>

export type OrderListResponse = {
  data: SalesOrder[]
  pagination: OrderPagination
  stats: OrderStats
}

export type OrderFilters = {
  page: number
  limit: number
  status: OrderStatusFilter
  dateFrom?: string
  dateTo?: string
}
