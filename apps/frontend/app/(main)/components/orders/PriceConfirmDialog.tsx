'use client'

import { PriceConfirmDialogProps } from './types'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { Message } from 'primereact/message'

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 2,
  }).format(value)

const PriceConfirmDialog = ({ visible, product, onHide, onAccept }: PriceConfirmDialogProps) => {
  if (!product) return null

  const price = product.price
  const vatRate = Number(product.vatRate ?? 0)

  const hasPrice = price !== null && Number.isFinite(price) && price > 0

  const footer = (
    <div className="flex gap-2">
      <Button
        type="button"
        label="Batal"
        severity="secondary"
        outlined
        className="flex-1"
        onClick={onHide}
      />

      <Button
        type="button"
        label="Gunakan Harga"
        icon="pi pi-check"
        className="flex-1"
        disabled={!hasPrice}
        onClick={onAccept}
      />
    </div>
  )

  return (
    <Dialog
      header="Konfirmasi Harga"
      visible={visible}
      onHide={onHide}
      footer={footer}
      modal
      draggable={false}
      resizable={false}
      style={{ width: '420px' }}
      breakpoints={{ '575px': '95vw' }}
    >
      <div className="flex flex-column gap-3">
        <div className="flex flex-column gap-1">
          <span className="font-semibold text-color">{product.itemName}</span>

          <small className="text-color-secondary">
            {product.itemCode}
            {product.salesUnit && ` · ${product.salesUnit}`}
          </small>
        </div>

        <Message
          severity="info"
          className="w-full"
          text="Customer belum pernah membeli produk ini."
        />

        {hasPrice && price !== null ? (
          <div className="surface-100 border-round p-3">
            <div className="flex flex-column gap-2">
              <small className="text-color-secondary">Harga Price List</small>

              <div className="flex align-items-baseline gap-1">
                <span className="text-xl font-bold">{formatRupiah(price)}</span>

                {product.salesUnit && (
                  <small className="text-color-secondary">/ {product.salesUnit}</small>
                )}
              </div>

              {vatRate > 0 && (
                <small className="text-color-secondary">Belum termasuk PPN {vatRate}%</small>
              )}

              <small className="text-color-secondary line-height-3">
                Harga price list digunakan sebagai dasar pesanan. Diskon atau harga final dapat
                disesuaikan pada tahap berikutnya.
              </small>
            </div>
          </div>
        ) : (
          <Message
            severity="warn"
            className="w-full"
            text="Harga price list belum tersedia untuk produk ini."
          />
        )}
      </div>
    </Dialog>
  )
}

export default PriceConfirmDialog
