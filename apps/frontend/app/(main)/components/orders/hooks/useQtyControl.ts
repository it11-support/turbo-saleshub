'use client'

import type {
  DiscountInputMode,
  QuantityDialogProps,
  SapPriceResponse,
  SapStockResponse,
  SelectedUnit,
  UseQtyControlProps,
} from '../types'
import { useEffect, useState } from 'react'

import { useOrderPortal } from '@/hooks/useOrderPortal'

export type { QtyConfirmResult } from '../types'

const roundDiscount = (value: number) => Number(value.toFixed(6))

const isValidPrice = (value: number | null): value is number =>
  value !== null && Number.isFinite(value) && value > 0

const useQtyControl = ({
  visible,
  product,
  cardCode,
  qty = 0,
  initialPrice,
  initialBasePrice,
  initialEffectiveDiscount,
  initialDiscountOverride,
  initialSelectedUnit = 'salesUnit',
  canEditDiscount = false,
  disabled = false,
  onClose,
  onConfirm,
}: UseQtyControlProps) => {
  // Quantity
  const [selectedUnit, setSelectedUnit] = useState<SelectedUnit>(initialSelectedUnit)
  const [dialogQuantity, setDialogQuantity] = useState(qty > 0 ? qty : 1)

  // Discount override
  const [discountOverride, setDiscountOverride] = useState<number | undefined>(
    initialDiscountOverride
  )

  const [showDiscountEditor, setShowDiscountEditor] = useState(false)

  const [discountInputMode, setDiscountInputMode] = useState<DiscountInputMode>('percent')

  const [discountInput, setDiscountInput] = useState<number | null>(null)

  // Product units
  const itemCode = product?.itemCode ?? ''
  const salesUnit = product?.salesUnit ?? ''
  const purchaseUnit = product?.purchaseUnit ?? null

  const salesPackSize = Number(product?.salesPackSize ?? 1)

  const purchasePackSize = Number(product?.purchasePackSize ?? 0)

  const conversionRatio = salesPackSize > 0 ? purchasePackSize / salesPackSize : 0

  const isEditing = qty > 0

  const [pricingChanged, setPricingChanged] = useState(false)

  const [useSapPricing, setUseSapPricing] = useState(false)

  const canConvert =
    Boolean(purchaseUnit) &&
    purchaseUnit !== salesUnit &&
    Number.isFinite(conversionRatio) &&
    conversionRatio > 0

  // Quantity conversion
  const convertedQty =
    selectedUnit === 'purchaseUnit' && canConvert
      ? dialogQuantity * conversionRatio
      : dialogQuantity

  const validConvertedQty =
    Number.isFinite(convertedQty) && Number.isInteger(convertedQty) && convertedQty > 0

  // SAP API
  const sapEnabled = visible && Boolean(itemCode) && Boolean(cardCode)

  const {
    data: stockData,
    error: stockError,
    isLoading: stockLoading,
    isValidating: stockValidating,
  } = useOrderPortal<SapStockResponse>(
    sapEnabled ? 'sap/stock' : null,
    {
      itemcode: itemCode,
    },
    {
      keepPreviousData: false,
      revalidateOnMount: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 0,
    }
  )

  const {
    data: priceData,
    error: priceError,
    isLoading: priceLoading,
    isValidating: priceValidating,
  } = useOrderPortal<SapPriceResponse>(
    sapEnabled ? 'sap/price' : null,
    {
      cardcode: cardCode,
      itemcode: itemCode,
    },
    {
      keepPreviousData: false,
      revalidateOnMount: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 0,
    }
  )

  // SAP loading
  const sapChecking =
    sapEnabled &&
    (stockLoading ||
      priceLoading ||
      stockValidating ||
      priceValidating ||
      (!stockError && stockData === undefined) ||
      (!priceError && priceData === undefined))

  // SAP response mapping
  const availableStock =
    sapEnabled && !stockError && stockData?.ItemCode === itemCode ? stockData.Available : null

  const sapPrice = sapEnabled && !priceError ? (priceData?.price ?? null) : null

  const sapBasePrice = sapEnabled && !priceError ? (priceData?.base ?? null) : null

  const sapDiscount = sapEnabled && !priceError ? (priceData?.discount ?? null) : null

  const stockUnit = stockData?.UoM ?? null

  const stockUnitMatches =
    Boolean(stockUnit) && stockUnit?.trim().toUpperCase() === salesUnit.trim().toUpperCase()

  const stockChecked =
    sapEnabled &&
    !stockError &&
    stockUnitMatches &&
    availableStock !== null &&
    Number.isFinite(availableStock)

  const priceChecked =
    sapEnabled &&
    !priceError &&
    isValidPrice(sapPrice) &&
    isValidPrice(sapBasePrice) &&
    sapDiscount !== null &&
    Number.isFinite(sapDiscount)

  // SAP error
  const sapCheckError = (() => {
    if (!sapEnabled) return null

    if (stockError) {
      return 'Gagal mengambil stok SAP.'
    }

    if (priceError) {
      return 'Gagal mengambil harga SAP.'
    }

    if (sapChecking) return null

    if (availableStock === null || !Number.isFinite(availableStock)) {
      return 'Data stok SAP belum dapat dibaca.'
    }

    if (!stockUnitMatches) {
      return `Satuan stok SAP (${stockUnit ?? '-'}) berbeda dengan satuan penjualan (${salesUnit}).`
    }

    if (!priceChecked) {
      return 'Data harga SAP belum dapat dibaca.'
    }

    return null
  })()

  const existingDiscount = sapDiscount ?? Number(product?.discountApplied ?? 0)

  const useSavedPricing = isEditing && !pricingChanged

  const basePrice =
    isEditing && !useSapPricing && isValidPrice(initialBasePrice ?? null)
      ? initialBasePrice!
      : isValidPrice(sapBasePrice)
        ? sapBasePrice
        : null

  const appliedDiscount =
    canEditDiscount && discountOverride !== undefined
      ? discountOverride
      : useSavedPricing && initialEffectiveDiscount !== undefined
        ? initialEffectiveDiscount
        : existingDiscount

  // Discount preview
  const previewDiscount = (() => {
    if (!showDiscountEditor) {
      return appliedDiscount
    }

    if (discountInput === null) {
      return appliedDiscount
    }

    if (discountInputMode === 'percent') {
      return discountInput
    }

    if (!isValidPrice(basePrice)) {
      return appliedDiscount
    }

    return (1 - discountInput / basePrice) * 100
  })()

  const effectiveDiscount = roundDiscount(previewDiscount)

  const validDiscount =
    Number.isFinite(effectiveDiscount) &&
    effectiveDiscount < 100 &&
    (!showDiscountEditor ||
      (discountInput !== null &&
        Number.isFinite(discountInput) &&
        (discountInputMode !== 'finalPrice' || discountInput > 0)))

  const hasManualOverride = canEditDiscount && discountOverride !== undefined

  // Final price
  const finalPrice = (() => {
    if (!isValidPrice(basePrice) || !validDiscount) {
      return null
    }

    // Pertahankan harga yang sudah tersimpan di keranjang.
    if (useSavedPricing && !showDiscountEditor && isValidPrice(initialPrice ?? null)) {
      return initialPrice!
    }

    // Harga SAP sudah termasuk diskon existing.
    if (!showDiscountEditor && !hasManualOverride && isValidPrice(sapPrice)) {
      return sapPrice
    }

    const calculatedPrice = basePrice * (1 - effectiveDiscount / 100)

    return isValidPrice(calculatedPrice) ? calculatedPrice : null
  })()

  // Reset dialog
  useEffect(() => {
    if (!visible || !itemCode) return

    const unit: SelectedUnit =
      initialSelectedUnit === 'purchaseUnit' && canConvert ? 'purchaseUnit' : 'salesUnit'

    setSelectedUnit(unit)
    setDialogQuantity(qty > 0 ? (unit === 'purchaseUnit' ? qty / conversionRatio : qty) : 1)

    setDiscountOverride(initialDiscountOverride)
    setShowDiscountEditor(false)
    setDiscountInputMode('percent')
    setDiscountInput(null)
    setPricingChanged(false)
    setUseSapPricing(false)
  }, [
    visible,
    itemCode,
    cardCode,
    qty,
    initialSelectedUnit,
    initialDiscountOverride,
    canConvert,
    conversionRatio,
  ])

  // Quantity handlers
  const handleQtyChange = (value: number) => {
    setDialogQuantity(Number.isFinite(value) ? Math.max(0, value) : 0)
  }

  const handleUnitChange = (value: SelectedUnit) => {
    if (value === selectedUnit) return

    if (value === 'purchaseUnit' && !canConvert) return

    setSelectedUnit(value)
  }

  // Discount handlers
  const handleOpenDiscount = () => {
    if (!canEditDiscount || !isValidPrice(basePrice)) {
      return
    }

    setDiscountInputMode('percent')
    setDiscountInput(appliedDiscount)
    setShowDiscountEditor(true)
  }

  const handleCancelDiscount = () => {
    setShowDiscountEditor(false)
    setDiscountInput(null)
  }

  const handleDiscountModeChange = (mode: DiscountInputMode) => {
    if (mode === discountInputMode) return

    if (mode === 'percent') {
      setDiscountInput(effectiveDiscount)
    } else {
      setDiscountInput(finalPrice)
    }

    setDiscountInputMode(mode)
  }

  const handleDiscountInputChange = (value: number | null) => {
    setDiscountInput(value)
  }

  const handleApplyDiscount = () => {
    if (!canEditDiscount || !validDiscount || !isValidPrice(finalPrice)) {
      return
    }

    setDiscountOverride(effectiveDiscount)
    setPricingChanged(true)
    setShowDiscountEditor(false)
    setDiscountInput(null)
  }

  const handleResetDiscount = () => {
    setDiscountOverride(undefined)
    setPricingChanged(true)
    setUseSapPricing(true)
    setDiscountInputMode('percent')
    setDiscountInput(null)
    setShowDiscountEditor(false)
  }

  // Final validation
  const cannotConfirm =
    !sapEnabled ||
    !product ||
    disabled ||
    showDiscountEditor ||
    !validDiscount ||
    !validConvertedQty ||
    sapChecking ||
    !stockChecked ||
    !priceChecked ||
    Boolean(sapCheckError) ||
    !isValidPrice(sapPrice) ||
    !isValidPrice(basePrice) ||
    !isValidPrice(finalPrice)

  const handleConfirmQty = () => {
    if (cannotConfirm || !product || !isValidPrice(finalPrice) || !isValidPrice(basePrice)) {
      return
    }

    onConfirm({
      product,
      qty: convertedQty,
      price: finalPrice,
      basePrice,
      effectiveDiscount,
      selectedUnit,
      ...(hasManualOverride ? { discountOverride } : {}),
    })

    onClose()
  }

  // QuantityDialog props
  const dialogProps: QuantityDialogProps = {
    visible,
    product,
    onHide: onClose,
    onConfirm: handleConfirmQty,

    qty,
    dialogQuantity,
    convertedQty,
    validConvertedQty,

    selectedUnit,
    salesUnit,
    purchaseUnit,
    purchasePackSize: conversionRatio,
    canConvert,

    onUnitChange: handleUnitChange,
    onQtyChange: handleQtyChange,

    disabled: cannotConfirm,
    sapChecking,
    stockChecked,
    priceChecked,
    sapPrice,
    sapCheckError,

    canEditDiscount,
    showDiscountEditor,
    discountInputMode,
    discountInput,
    existingDiscount,
    effectiveDiscount,
    basePrice,
    finalPrice,
    validDiscount,

    onDiscountModeChange: handleDiscountModeChange,

    onDiscountInputChange: handleDiscountInputChange,

    onOpenDiscount: handleOpenDiscount,
    onCancelDiscount: handleCancelDiscount,
    onApplyDiscount: handleApplyDiscount,
    onResetDiscount: handleResetDiscount,
  }

  return {
    dialogProps,

    selectedUnit,
    dialogQuantity,
    convertedQty,
    availableStock,

    discountOverride,
    effectiveDiscount,
    basePrice,
    finalPrice,

    sapChecking,
    sapCheckError,
    cannotConfirm,

    handleConfirmQty,
  }
}

export default useQtyControl
