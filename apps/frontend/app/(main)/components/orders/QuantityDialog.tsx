'use client'

import { QuantityDialogProps, SelectedUnit } from './types'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { Divider } from 'primereact/divider'
import { Dropdown } from 'primereact/dropdown'
import { InputNumber } from 'primereact/inputnumber'
import { Message } from 'primereact/message'
import { ProgressSpinner } from 'primereact/progressspinner'
import { SelectButton } from 'primereact/selectbutton'

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)

const DISCOUNT_MODES = [
  { label: 'Diskon (%)', value: 'percent' },
  { label: 'Final Price', value: 'finalPrice' },
]

const QuantityDialog = (props: QuantityDialogProps) => {
  const {
    visible,
    product,
    onHide,
    onConfirm,

    qty,
    dialogQuantity,
    convertedQty,
    validConvertedQty,

    selectedUnit,
    salesUnit,
    purchaseUnit,
    purchasePackSize,
    canConvert,

    onUnitChange,
    onQtyChange,

    disabled,
    canEditDiscount,
    showDiscountEditor,
    discountInputMode,
    discountInput,
    validDiscount,
    existingDiscount,

    onDiscountModeChange,
    onDiscountInputChange,
    onOpenDiscount,
    onCancelDiscount,
    onApplyDiscount,
    onResetDiscount,
    sapChecking,
    stockChecked,
    priceChecked,
    sapPrice,
    sapCheckError,
    basePrice,
    finalPrice,
    effectiveDiscount,
  } = props

  if (!product) return null

  const vatRate = Number(product.vatRate ?? 0)

  const cannotConfirm =
    showDiscountEditor ||
    !validDiscount ||
    !validConvertedQty ||
    disabled ||
    sapChecking ||
    !stockChecked ||
    !priceChecked ||
    sapPrice === null ||
    basePrice === null ||
    finalPrice === null

  const grossSubtotal = validConvertedQty && basePrice !== null ? convertedQty * basePrice : 0

  const subtotal = validConvertedQty && finalPrice !== null ? convertedQty * finalPrice : 0

  const discountAmount = grossSubtotal - subtotal
  const vatAmount = subtotal * (vatRate / 100)
  const total = subtotal + vatAmount

  const unitOptions: {
    label: string
    value: SelectedUnit
  }[] = [
    {
      label: salesUnit,
      value: 'salesUnit',
    },
  ]

  if (canConvert && purchaseUnit) {
    unitOptions.push({
      label: `${purchaseUnit} (${purchasePackSize} ${salesUnit})`,
      value: 'purchaseUnit',
    })
  }

  const footer = (
    <Button
      type="button"
      label="Tambah ke Keranjang"
      icon="pi pi-shopping-cart"
      className="w-full"
      disabled={cannotConfirm}
      onClick={onConfirm}
    />
  )

  return (
    <Dialog
      header="Tambah ke Keranjang"
      visible={visible}
      onHide={onHide}
      footer={footer}
      modal
      draggable={false}
      resizable={false}
      style={{ width: '460px' }}
      breakpoints={{ '575px': '95vw' }}
    >
      <div className="flex flex-column gap-3">
        {/* Informasi Produk */}
        <div className="flex flex-column gap-1">
          <span className="font-semibold text-color">{product.itemName}</span>

          <small className="text-color-secondary">{product.itemCode}</small>
        </div>

        {/* Harga Dasar */}
        <div className="flex align-items-center justify-content-between gap-2">
          <div className="flex flex-column gap-1">
            {sapChecking ? (
              <small className="text-color-secondary">Memeriksa harga...</small>
            ) : basePrice !== null ? (
              <>
                <span className="font-semibold text-lg">
                  {formatRupiah(basePrice)}
                  {salesUnit && ` / ${salesUnit}`}
                </span>

                {vatRate > 0 && (
                  <small className="text-color-secondary">Belum termasuk PPN {vatRate}%</small>
                )}
              </>
            ) : (
              <small className="text-orange-500">Harga SAP belum tersedia</small>
            )}
          </div>

          {canEditDiscount && basePrice !== null && basePrice > 0 && (
            <Button
              type="button"
              label={showDiscountEditor ? 'Batal' : 'Ubah Harga'}
              icon={showDiscountEditor ? 'pi pi-times-circle' : 'pi pi-pencil'}
              severity={showDiscountEditor ? 'danger' : undefined}
              text
              size="small"
              className="flex-shrink-0"
              disabled={sapChecking}
              onClick={showDiscountEditor ? onCancelDiscount : onOpenDiscount}
            />
          )}
        </div>

        {qty > 0 && (
          <small className="text-color-secondary">
            Sudah di keranjang: {qty} {salesUnit}
          </small>
        )}

        {/* Satuan dan Quantity */}
        <div className="grid">
          <div className="col-6">
            <div className="flex flex-column gap-2">
              <label htmlFor="order-unit" className="font-medium text-sm">
                Satuan
              </label>

              <Dropdown
                inputId="order-unit"
                value={selectedUnit}
                options={unitOptions}
                optionLabel="label"
                optionValue="value"
                className="w-full"
                onChange={(event) => onUnitChange(event.value)}
              />
            </div>
          </div>

          <div className="col-6">
            <div className="flex flex-column gap-2">
              <label htmlFor="order-qty" className="font-medium text-sm">
                Qty
              </label>

              <InputNumber
                inputId="order-qty"
                value={dialogQuantity}
                onValueChange={(event) => onQtyChange(event.value ?? 0)}
                min={0}
                step={1}
                useGrouping={false}
                showButtons
                buttonLayout="horizontal"
                decrementButtonClassName="p-button-secondary p-button-outlined"
                incrementButtonClassName="p-button-secondary p-button-outlined"
                decrementButtonIcon="pi pi-minus"
                incrementButtonIcon="pi pi-plus"
                className="w-full"
                inputClassName="w-full min-w-0 text-center font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Konversi Satuan */}
        {validConvertedQty && selectedUnit === 'purchaseUnit' && (
          <div className="surface-100 border-round p-3">
            <span className="text-sm text-color-secondary">Konversi:</span>

            <span className="ml-2 font-semibold text-sm">
              {dialogQuantity} {purchaseUnit}
              {' = '}
              {convertedQty} {salesUnit}
            </span>
          </div>
        )}

        {/* Discount Editor */}
        {canEditDiscount && showDiscountEditor && basePrice !== null && basePrice > 0 && (
          <div className="border-1 surface-border border-round p-3 flex flex-column gap-3">
            <div className="flex align-items-center justify-content-between">
              <span className="font-semibold text-sm">Diskon</span>

              <Button
                type="button"
                label="Reset"
                icon="pi pi-refresh"
                severity="danger"
                size="small"
                text
                disabled={discountInput === null}
                onClick={onResetDiscount}
              />
            </div>

            <div className="flex justify-content-between text-sm">
              <span className="text-color-secondary">Diskon existing</span>

              <span className="font-medium">{existingDiscount}%</span>
            </div>

            <SelectButton
              value={discountInputMode}
              options={DISCOUNT_MODES}
              optionLabel="label"
              optionValue="value"
              allowEmpty={false}
              className="flex w-full"
              onChange={(event) => {
                if (event.value === 'percent' || event.value === 'finalPrice') {
                  onDiscountModeChange(event.value)
                }
              }}
            />

            {discountInputMode === 'percent' ? (
              <InputNumber
                value={discountInput}
                onValueChange={(event) => onDiscountInputChange(event.value ?? null)}
                suffix="%"
                locale="id-ID"
                maxFractionDigits={6}
                placeholder={String(existingDiscount)}
                className="w-full"
                inputClassName={`w-full ${!validDiscount ? 'p-invalid' : ''}`}
              />
            ) : (
              <InputNumber
                value={discountInput}
                onValueChange={(event) => onDiscountInputChange(event.value ?? null)}
                mode="currency"
                currency="IDR"
                locale="id-ID"
                minFractionDigits={0}
                maxFractionDigits={2}
                placeholder={sapPrice !== null ? formatRupiah(sapPrice) : 'Rp 0'}
                className="w-full"
                inputClassName={`w-full ${!validDiscount ? 'p-invalid' : ''}`}
              />
            )}

            {!validDiscount && (
              <small className="text-red-500">Nilai diskon atau harga tidak valid.</small>
            )}

            <div className="flex justify-content-between text-sm">
              <span className="text-color-secondary">Discount Applied</span>

              <span className="font-semibold">{Number(effectiveDiscount.toFixed(6))}%</span>
            </div>

            <div className="border-top-1 surface-border pt-3 flex justify-content-between align-items-center">
              <small className="text-color-secondary">Final Price / {salesUnit}</small>

              <span className="font-bold">
                {finalPrice !== null ? formatRupiah(finalPrice) : '-'}
              </span>
            </div>

            <Button
              type="button"
              label="Terapkan"
              icon="pi pi-check"
              className="w-full"
              disabled={!validDiscount || finalPrice === null || sapChecking}
              onClick={onApplyDiscount}
            />
          </div>
        )}

        {/* Status Validasi SAP */}
        {sapChecking ? (
          <div className="surface-100 border-round p-3 flex align-items-center gap-2">
            <ProgressSpinner style={{ width: '20px', height: '20px' }} strokeWidth="5" />

            <small className="text-color-secondary">Memeriksa harga dan stok SAP...</small>
          </div>
        ) : sapCheckError ? (
          <Message severity="error" text={sapCheckError} className="w-full" />
        ) : stockChecked && priceChecked ? (
          <Message
            severity="success"
            text="Harga dan stok telah diverifikasi."
            className="w-full"
          />
        ) : (
          <Message
            severity="warn"
            className="w-full"
            text={stockChecked ? 'Harga SAP belum diverifikasi.' : 'Stok belum berhasil diperiksa.'}
          />
        )}

        <Divider className="my-1" />

        {/* Ringkasan Harga */}
        <div className="flex flex-column gap-3">
          <div className="flex justify-content-between text-sm">
            <span className="text-color-secondary">Subtotal</span>

            <span className="font-medium">{formatRupiah(grossSubtotal)}</span>
          </div>

          {effectiveDiscount !== 0 && (
            <div className="flex justify-content-between text-sm">
              <span className="text-color-secondary">
                {effectiveDiscount > 0 ? 'Diskon' : 'Markup'}
                {' ('}
                {Math.abs(Number(effectiveDiscount.toFixed(4)))}
                %)
              </span>

              <span
                className={`font-medium ${
                  discountAmount > 0 ? 'text-green-600' : 'text-orange-500'
                }`}
              >
                {discountAmount > 0 ? '-' : discountAmount < 0 ? '+' : ''}
                {formatRupiah(Math.abs(discountAmount))}
              </span>
            </div>
          )}

          {vatRate > 0 && (
            <div className="flex justify-content-between text-sm">
              <span className="text-color-secondary">PPN ({vatRate}%)</span>

              <span className="font-medium">{formatRupiah(vatAmount)}</span>
            </div>
          )}

          <div className="border-top-1 surface-border pt-3 flex align-items-center justify-content-between">
            <span className="font-semibold">Total</span>

            <span className="font-bold text-xl">{formatRupiah(total)}</span>
          </div>
        </div>
      </div>
    </Dialog>
  )
}

export default QuantityDialog
