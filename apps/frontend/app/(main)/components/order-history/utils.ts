import type { OrderInvoice, OrderItem, OrderStatus, SapInvoiceItem } from './type'

export const STATUS_CONFIG = {
  draft: {
    label: 'Draft',
    severity: 'secondary',
  },
  pending: {
    label: 'Order Diterima',
    severity: 'info',
  },
  processing: {
    label: 'Diproses',
    severity: 'warning',
  },
  invoiced: {
    label: 'Faktur Terbit',
    severity: 'success',
  },
  cancelled: {
    label: 'Dibatalkan',
    severity: 'danger',
  },
} as const satisfies Record<
  OrderStatus,
  {
    label: string
    severity: string
  }
>

export const formatOrderDate = (value: string) => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

export const formatRupiah = (value: number | null | undefined) => {
  if (value == null || !Number.isFinite(value)) {
    return '-'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)
}

export const formatInvoiceDate = (date: string) =>
  new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

export const getInvoiceItemPricing = (item: SapInvoiceItem) => {
  const qty = Number(item.qty ?? 0)

  const discount = Number(item.discountApplied ?? 0)

  const subtotal = item.lineTotal ?? null

  const netPrice = item.netPrice ?? (qty > 0 && subtotal != null ? subtotal / qty : null)

  const price = item.price ?? null

  const grossSubtotal = price != null ? price * qty : null

  const discountAmount = grossSubtotal != null && subtotal != null ? grossSubtotal - subtotal : null

  const vatRate = item.vatRate != null ? Number(item.vatRate) : null

  // Menggunakan PPN aktual SAP.
  const vatAmount = item.vatAmount ?? null

  const total = subtotal != null && vatAmount != null ? subtotal + vatAmount : null

  return {
    qty,
    price,
    netPrice,
    discount,
    vatRate,
    grossSubtotal,
    discountAmount,
    subtotal,
    vatAmount,
    total,
  }
}

export const getOrderItemPricing = (item: OrderItem) => {
  const qty = Number(item.qty ?? 0)

  const discount = Number(item.discountApplied ?? 0)

  const vatRate = item.product.vatRate != null ? Number(item.product.vatRate) : null

  // Harga net berdasarkan snapshot order.
  const netPrice = item.price ?? null

  const subtotal = item.lineTotal ?? (netPrice != null ? netPrice * qty : null)

  // Rekonstruksi harga sebelum diskon.
  const discountFactor = 1 - discount / 100

  const price = netPrice != null && discountFactor > 0 ? netPrice / discountFactor : null

  const grossSubtotal = price != null ? price * qty : null

  const discountAmount = grossSubtotal != null && subtotal != null ? grossSubtotal - subtotal : null

  const vatAmount = subtotal != null && vatRate != null ? subtotal * (vatRate / 100) : null

  const total = subtotal != null && vatAmount != null ? subtotal + vatAmount : null

  return {
    qty,
    price,
    netPrice,
    discount,
    vatRate,
    grossSubtotal,
    discountAmount,
    subtotal,
    vatAmount,
    total,
  }
}

export type ItemPricing = ReturnType<typeof getOrderItemPricing>

export const getPricingSummary = (lines: ItemPricing[]) => {
  const sumField = (field: 'grossSubtotal' | 'subtotal' | 'vatAmount') => {
    if (lines.length === 0 || lines.some((line) => line[field] == null)) {
      return null
    }

    return lines.reduce((sum, line) => sum + (line[field] ?? 0), 0)
  }

  const grossSubtotal = sumField('grossSubtotal')
  const subtotal = sumField('subtotal')
  const vatTotal = sumField('vatAmount')

  const discountAmount = grossSubtotal != null && subtotal != null ? grossSubtotal - subtotal : null

  const total = subtotal != null && vatTotal != null ? subtotal + vatTotal : null

  return {
    grossSubtotal,
    subtotal,
    discountAmount,
    vatTotal,
    total,
  }
}

export const getOrderInvoiceCoverage = ({
  items,
  invoices = [],
}: {
  items: OrderItem[]
  invoices?: OrderInvoice[]
}) => {
  const validInvoices = invoices.filter((invoice) => invoice.canceled === 'N')

  const hasInvoice = validInvoices.length > 0

  const hasCompleteDetails =
    hasInvoice && validInvoices.every((invoice) => (invoice.items?.length ?? 0) > 0)

  if (!hasInvoice || !hasCompleteDetails) {
    return {
      validInvoices,
      hasInvoice,
      hasCompleteDetails,
      remainingItems: items,
      isFullyInvoiced: false,
    }
  }

  const invoicedQtyByItem = new Map<string, number>()

  for (const invoice of validInvoices) {
    for (const item of invoice.items ?? []) {
      if (!item.itemCode) continue

      const itemCode = String(item.itemCode)
      const qty = Number(item.qty ?? 0)

      if (!Number.isFinite(qty) || qty <= 0) continue

      invoicedQtyByItem.set(itemCode, (invoicedQtyByItem.get(itemCode) ?? 0) + qty)
    }
  }

  const remainingItems: OrderItem[] = items.flatMap((item) => {
    const itemCode = String(item.product.itemCode)
    const orderedQty = Number(item.qty)

    const availableInvoicedQty = invoicedQtyByItem.get(itemCode) ?? 0

    const invoicedQty = Math.min(orderedQty, availableInvoicedQty)

    const remainingQty = Math.max(0, orderedQty - invoicedQty)

    invoicedQtyByItem.set(itemCode, availableInvoicedQty - invoicedQty)

    if (remainingQty <= 0.000001) return []

    return [
      {
        ...item,
        qty: remainingQty,
        lineTotal:
          item.lineTotal != null && orderedQty > 0
            ? (item.lineTotal / orderedQty) * remainingQty
            : item.lineTotal,
      },
    ]
  })

  return {
    validInvoices,
    hasInvoice,
    hasCompleteDetails,
    remainingItems,
    isFullyInvoiced: remainingItems.length === 0,
  }
}
