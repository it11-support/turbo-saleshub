'use client'

import type { QtyConfirmResult } from './hooks/useQtyControl'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { InputTextarea } from 'primereact/inputtextarea'
import { Message } from 'primereact/message'

type CartSummaryProps = {
  visible: boolean
  cart: QtyConfirmResult[]
  notes: string
  isSubmitting?: boolean
  onHide: () => void
  onNotesChange: (value: string) => void
  onQtyChange: (itemCode: string, qty: number) => void
  onRemove: (itemCode: string) => void
  onSubmit: () => void
  submitError?: string | null
}

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)

const CartSummary = ({
  visible,
  cart,
  notes,
  isSubmitting = false,
  onHide,
  onNotesChange,
  onQtyChange,
  onRemove,
  onSubmit,
  submitError,
}: CartSummaryProps) => {
  const rows = cart.map((item) => {
    const vatRate = Number(item.product.vatRate ?? 0)

    const grossSubtotal = item.basePrice * item.qty
    const netSubtotal = item.price * item.qty
    const adjustment = grossSubtotal - netSubtotal
    const vatAmount = netSubtotal * (vatRate / 100)

    return {
      ...item,
      itemCode: item.product.itemCode,
      itemName: item.product.itemName,
      salesUnit: item.product.salesUnit,
      vatRate,
      grossSubtotal,
      netSubtotal,
      discountAmount: Math.max(0, adjustment),
      markupAmount: Math.max(0, -adjustment),
      vatAmount,
      total: netSubtotal + vatAmount,
    }
  })

  const summary = rows.reduce(
    (acc, item) => {
      acc.totalQty += item.qty
      acc.grossSubtotal += item.grossSubtotal
      acc.discount += item.discountAmount
      acc.markup += item.markupAmount
      acc.netSubtotal += item.netSubtotal
      acc.vat += item.vatAmount
      acc.grandTotal += item.total

      return acc
    },
    {
      totalQty: 0,
      grossSubtotal: 0,
      discount: 0,
      markup: 0,
      netSubtotal: 0,
      vat: 0,
      grandTotal: 0,
    }
  )

  const footer = (
    <div className="flex justify-content-end gap-2">
      <Button
        type="button"
        label="Lanjut Belanja"
        severity="secondary"
        outlined
        size="small"
        disabled={isSubmitting}
        onClick={onHide}
      />

      <Button
        type="button"
        label="Buat Pesanan"
        icon="pi pi-check"
        size="small"
        loading={isSubmitting}
        disabled={cart.length === 0 || isSubmitting}
        onClick={onSubmit}
      />
    </div>
  )

  return (
    <Dialog
      header={`Ringkasan Pesanan (${cart.length} Produk)`}
      visible={visible}
      onHide={onHide}
      footer={footer}
      modal
      draggable={false}
      resizable={false}
      closable={!isSubmitting}
      closeOnEscape={!isSubmitting}
      style={{ width: '600px' }}
      breakpoints={{
        '768px': '95vw',
      }}
    >
      <div className="flex flex-column gap-3">
        {/* Submit Error */}
        {submitError && <Message severity="error" text={submitError} className="w-full" />}
        {/* Product List */}
        <div
          className="flex flex-column"
          style={{
            maxHeight: '350px',
            overflowY: 'auto',
          }}
        >
          {rows.length === 0 ? (
            <div className="flex flex-column align-items-center gap-2 p-5">
              <i className="pi pi-shopping-cart text-3xl text-color-secondary" />

              <span className="text-sm text-color-secondary">Keranjang masih kosong.</span>
            </div>
          ) : (
            rows.map((item, index) => (
              <div
                key={item.itemCode}
                className="flex align-items-start gap-3 py-3 border-bottom-1 surface-border"
              >
                {/* Number */}
                <small className="text-color-secondary pt-1">
                  {String(index + 1).padStart(2, '0')}
                </small>

                {/* Product Detail */}
                <div className="flex-1 flex flex-column gap-2 min-w-0">
                  {/* Product Name */}
                  <div className="flex align-items-start justify-content-between gap-2">
                    <span className="font-semibold text-sm line-height-3">{item.itemName}</span>

                    <Button
                      type="button"
                      icon="pi pi-trash"
                      severity="secondary"
                      text
                      rounded
                      size="small"
                      className="flex-shrink-0"
                      tooltip="Hapus produk"
                      aria-label="Hapus produk"
                      disabled={isSubmitting}
                      onClick={() => onRemove(item.itemCode)}
                    />
                  </div>

                  {/* Price & Discount */}
                  <div className="flex align-items-center gap-2 flex-wrap">
                    <small className="text-color-secondary">
                      {formatRupiah(item.price)}
                      {item.salesUnit && ` / ${item.salesUnit}`}
                    </small>

                    {item.effectiveDiscount !== 0 && (
                      <small
                        className={
                          item.effectiveDiscount > 0
                            ? 'text-green-600 font-medium'
                            : 'text-orange-500 font-medium'
                        }
                      >
                        {item.effectiveDiscount > 0 ? '-' : '+'}
                        {Math.abs(Number(item.effectiveDiscount.toFixed(4)))}%
                      </small>
                    )}
                  </div>

                  {/* Quantity & Subtotal */}
                  <div className="flex align-items-center justify-content-between gap-2 mt-1">
                    <div className="flex align-items-center gap-2">
                      <div className="flex align-items-center border-1 surface-border border-round overflow-hidden">
                        <Button
                          type="button"
                          icon="pi pi-minus"
                          severity="secondary"
                          text
                          size="small"
                          className="border-noround"
                          style={{ width: '32px', height: '32px' }}
                          disabled={isSubmitting || item.qty <= 1}
                          aria-label="Kurangi quantity"
                          onClick={() => onQtyChange(item.itemCode, item.qty - 1)}
                        />

                        <span
                          className="text-sm font-semibold text-center border-x-1 surface-border px-2"
                          style={{
                            minWidth: '40px',
                            lineHeight: '32px',
                          }}
                        >
                          {item.qty.toLocaleString('id-ID')}
                        </span>

                        <Button
                          type="button"
                          icon="pi pi-plus"
                          severity="secondary"
                          text
                          size="small"
                          className="border-noround"
                          style={{ width: '32px', height: '32px' }}
                          disabled={isSubmitting}
                          aria-label="Tambah quantity"
                          onClick={() => onQtyChange(item.itemCode, item.qty + 1)}
                        />
                      </div>

                      <small className="text-color-secondary">{item.salesUnit}</small>
                    </div>
                    <div className="flex flex-column align-items-end gap-1">
                      <span className="font-semibold text-sm">
                        {formatRupiah(item.netSubtotal)}
                      </span>

                      {item.vatRate > 0 && (
                        <small className="text-color-secondary">
                          + PPN {item.vatRate}% ({formatRupiah(item.vatAmount)})
                        </small>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Order Summary */}
        <div className="surface-100 border-round p-3">
          <div className="flex flex-column gap-2 text-sm">
            {/* Total Quantity */}
            <div className="flex justify-content-between">
              <span className="text-color-secondary">Total unit</span>

              <span>{summary.totalQty.toLocaleString('id-ID')}</span>
            </div>

            {/* Gross Subtotal */}
            <div className="flex justify-content-between">
              <span className="text-color-secondary">Subtotal</span>

              <span>{formatRupiah(summary.grossSubtotal)}</span>
            </div>

            {/* Discount */}
            {summary.discount > 0 && (
              <div className="flex justify-content-between">
                <span className="text-color-secondary">Diskon</span>

                <span className="text-green-600 font-medium">
                  -{formatRupiah(summary.discount)}
                </span>
              </div>
            )}

            {/* Markup */}
            {summary.markup > 0 && (
              <div className="flex justify-content-between">
                <span className="text-color-secondary">Markup</span>

                <span className="text-orange-500 font-medium">+{formatRupiah(summary.markup)}</span>
              </div>
            )}

            {/* VAT */}
            <div className="flex justify-content-between">
              <span className="text-color-secondary">PPN</span>

              <span>{formatRupiah(summary.vat)}</span>
            </div>
          </div>

          {/* Grand Total */}
          <div className="border-top-1 surface-border mt-3 pt-3 flex align-items-center justify-content-between gap-2">
            <span className="font-semibold">Total pesanan</span>

            <span className="text-xl font-bold">{formatRupiah(summary.grandTotal)}</span>
          </div>
        </div>

        {/* Order Notes */}
        <div className="flex flex-column gap-2">
          <label htmlFor="order-notes" className="text-sm font-medium">
            Catatan pesanan
          </label>

          <InputTextarea
            id="order-notes"
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder="Tambahkan catatan (opsional)"
            rows={2}
            autoResize
            disabled={isSubmitting}
            className="w-full text-sm"
          />
        </div>
      </div>
    </Dialog>
  )
}

export default CartSummary
