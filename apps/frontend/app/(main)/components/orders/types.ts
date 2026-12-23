export type Customer = {
  id: string | number
  CardCode: string
  CardName: string
  SalesName?: string | null
}

export type CustomerResponse = {
  data: Customer[]
}

export type CustomerSelectionProps = {
  onSelect: (customer: Customer) => void
}

export type PriceSource = 'actual' | 'pricelist'

export type Product = {
  id: string
  itemCode: string
  itemName: string
  salesUnit: string | null
  price: number | null
  currency: string | null
  priceSource: PriceSource
  vatGroup: string | null
  vatRate: string | number | null
  discountApplied: number | null
  lastInvoicePrice: number | null
  lastInvoiceBasePrice: number | null
  lastInvoiceDate: string | null
  currentPrice: number | null
  priceIncreased: boolean
  purchaseUnit: string | null
  purchasePackSize: number | string | null
  salesPackSize: number | string | null
}

export type DiscountInputMode = 'percent' | 'finalPrice'
export type SelectedUnit = 'salesUnit' | 'purchaseUnit'

export type QuantityDialogProps = {
  visible: boolean
  product: Product | null
  onHide: () => void
  onConfirm: () => void

  qty: number
  dialogQuantity: number
  convertedQty: number
  validConvertedQty: boolean

  selectedUnit: SelectedUnit
  salesUnit: string
  purchaseUnit: string | null
  purchasePackSize: number
  canConvert: boolean

  onUnitChange: (value: SelectedUnit) => void
  onQtyChange: (value: number) => void

  disabled: boolean
  sapChecking: boolean
  stockChecked: boolean
  priceChecked: boolean
  sapPrice: number | null
  sapCheckError: string | null

  canEditDiscount: boolean
  showDiscountEditor: boolean
  discountInputMode: DiscountInputMode
  existingDiscount: number
  discountInput: number | null
  effectiveDiscount: number
  basePrice: number | null
  finalPrice: number | null
  validDiscount: boolean

  onDiscountModeChange: (mode: DiscountInputMode) => void
  onDiscountInputChange: (value: number | null) => void
  onOpenDiscount: () => void
  onCancelDiscount: () => void
  onApplyDiscount: () => void
  onResetDiscount: () => void
}

export type PriceConfirmDialogProps = {
  visible: boolean
  product: Product | null
  onHide: () => void
  onAccept: () => void
}

export type QtyConfirmResult = {
  product: Product
  qty: number
  price: number
  basePrice: number
  effectiveDiscount: number
  discountOverride?: number
  selectedUnit: SelectedUnit
}

export type UseQtyControlProps = {
  visible: boolean
  product: Product | null
  cardCode: string

  qty?: number
  initialPrice?: number
  initialBasePrice?: number
  initialEffectiveDiscount?: number
  initialDiscountOverride?: number
  initialSelectedUnit?: SelectedUnit
  canEditDiscount?: boolean
  disabled?: boolean

  onClose: () => void
  onConfirm: (result: QtyConfirmResult) => void
}

export type SapStockResponse = {
  ItemCode: string
  Available: number
  UoM: string
}

export type SapPriceResponse = {
  base: number
  price: number
  discount: number
}

export type CreateOrderPayload = {
  kind: 'order'
  cardCode: string
  items: {
    itemCode: string
    qty: number
    discountApplied?: number
  }[]
  notes: string
}

export type CreateOrderResponse = {
  data: {
    id: string
    kind: 'order'
    status: string
  }
}
