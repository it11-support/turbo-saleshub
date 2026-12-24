'use client'

import CartSummary from './CartSummary'
import useQtyControl, { type QtyConfirmResult } from './hooks/useQtyControl'
import PriceConfirmDialog from './PriceConfirmDialog'
import QuantityDialog from './QuantityDialog'
import type {
  CreateOrderPayload,
  CreateOrderResponse,
  Customer,
  PriceSource,
  Product,
} from './types'
import { Avatar } from 'primereact/avatar'
import { Button } from 'primereact/button'
import { DataView } from 'primereact/dataview'
import { InputText } from 'primereact/inputtext'
import { Message } from 'primereact/message'
import { Panel } from 'primereact/panel'
import { ProgressSpinner } from 'primereact/progressspinner'
import { Tag } from 'primereact/tag'
import { useEffect, useState } from 'react'

import { useOrderPortal } from '@/hooks/useOrderPortal'
import { useOrderPortalMutation } from '@/hooks/useOrderPortalMutation'

type ProductResponse = {
  data: Product[]
  suggestions: Product[]
  meta: {
    current_page: number
    total_pages: number
    total_records: number
    limit: number
  }
}

type ProductSelectionProps = {
  customer: Customer
  onSelect?: (product: Product) => void
}

type ActiveDialog = 'price' | 'quantity' | null

const PAGE_SIZE = 20

const formatPrice = (price: number) =>
  new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(price)

const ProductSelection = ({ customer, onSelect }: ProductSelectionProps) => {
  // Catalog state
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const [priceSource, setPriceSource] = useState<PriceSource>('actual')

  // Dialog state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null)
  // Cart state
  const [cart, setCart] = useState<QtyConfirmResult[]>([])
  const [showCart, setShowCart] = useState(false)
  const [notes, setNotes] = useState('')

  const existingCartItem = cart.find((item) => item.product.itemCode === selectedProduct?.itemCode)

  const [submitError, setSubmitError] = useState<string | null>(null)

  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null)

  const { trigger: createOrder, isMutating: isSubmitting } = useOrderPortalMutation<
    CreateOrderResponse,
    CreateOrderPayload
  >('requests')

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [search])

  // History Pembelian
  const actual = useOrderPortal<ProductResponse>(
    'categories/products',
    {
      cardCode: customer.CardCode,
      pageSize: PAGE_SIZE,
      search: query,
      priceSource: 'actual',
      page: priceSource === 'actual' ? page : 1,
    },
    {
      keepPreviousData: false,
    }
  )

  // Produk Lainnya
  const pricelist = useOrderPortal<ProductResponse>(
    'categories/products',
    {
      cardCode: customer.CardCode,
      pageSize: PAGE_SIZE,
      search: query,
      priceSource: 'pricelist',
      page: priceSource === 'pricelist' ? page : 1,
    },
    {
      keepPreviousData: false,
    }
  )

  const active = priceSource === 'actual' ? actual : pricelist

  const products = active.data?.data ?? []
  const meta = active.data?.meta

  const actualCount = actual.data?.meta.total_records
  const pricelistCount = pricelist.data?.meta.total_records

  const totalPages = meta?.total_pages ?? 0

  const loading = search.trim() !== query || active.isLoading

  // Catalog handlers
  const handleChangeSource = (source: PriceSource) => {
    if (source === priceSource) return

    setPriceSource(source)
    setPage(1)
  }

  const handleClear = () => {
    setSearch('')
    setQuery('')
    setPage(1)
  }

  // Dialog handlers
  const handleSelect = (product: Product) => {
    setSelectedProduct(product)

    const exists = cart.some((item) => item.product.itemCode === product.itemCode)

    setActiveDialog(!exists && product.priceSource === 'pricelist' ? 'price' : 'quantity')
  }

  const handleAcceptPrice = () => {
    setActiveDialog('quantity')
  }

  const handleCloseDialog = () => {
    setActiveDialog(null)
    setSelectedProduct(null)
  }

  // Cart handlers
  const handleAddToCart = (result: QtyConfirmResult) => {
    setCart((previous) => {
      const existing = previous.find((item) => item.product.itemCode === result.product.itemCode)

      if (!existing) {
        return [...previous, result]
      }

      return previous.map((item) =>
        item.product.itemCode === result.product.itemCode ? result : item
      )
    })

    onSelect?.(result.product)
  }

  const handleRemoveFromCart = (itemCode: string) => {
    setCart((previous) => previous.filter((item) => item.product.itemCode !== itemCode))
  }

  const handleSubmitOrder = async () => {
    if (isSubmitting || cart.length === 0) return

    setSubmitError(null)
    setCreatedOrderId(null)

    const payload: CreateOrderPayload = {
      channel: 'saleshub',
      cardCode: customer.CardCode,
      items: cart.map((item) => ({
        itemCode: item.product.itemCode,
        qty: item.qty,
        ...(item.discountOverride !== undefined ? { discountApplied: item.discountOverride } : {}),
      })),
      notes: notes.trim(),
    }

    try {
      const response = await createOrder(payload)

      const order = response?.data

      if (!order?.id) {
        throw new Error(
          'Response order tidak valid. Periksa daftar pesanan sebelum mencoba kembali.'
        )
      }

      // Reset order state
      setCart([])
      setNotes('')
      setShowCart(false)
      setSelectedProduct(null)
      setActiveDialog(null)
      setSubmitError(null)

      // Success message
      setCreatedOrderId(order.id)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Gagal membuat pesanan.')
    }
  }

  const handleCartQtyChange = (itemCode: string, qty: number) => {
    if (!Number.isInteger(qty) || qty < 1) return

    setCart((previous) =>
      previous.map((item) =>
        item.product.itemCode === itemCode
          ? {
              ...item,
              qty,
            }
          : item
      )
    )
  }

  // Quantity control
  const { dialogProps } = useQtyControl({
    visible: activeDialog === 'quantity',
    product: selectedProduct,
    cardCode: customer.CardCode,

    qty: existingCartItem?.qty ?? 0,

    initialPrice: existingCartItem?.price,
    initialBasePrice: existingCartItem?.basePrice,
    initialEffectiveDiscount: existingCartItem?.effectiveDiscount,
    initialDiscountOverride: existingCartItem?.discountOverride,
    initialSelectedUnit: existingCartItem?.selectedUnit ?? 'salesUnit',

    canEditDiscount: true,

    onClose: handleCloseDialog,
    onConfirm: handleAddToCart,
  })

  // Cart summary
  const cartTotalQty = cart.reduce((total, item) => total + item.qty, 0)

  // Category button
  const categoryButton = (source: PriceSource, label: string, count?: number) => {
    const selected = priceSource === source

    return (
      <Button
        type="button"
        outlined
        severity={selected ? undefined : 'secondary'}
        className={`w-full justify-content-start ${selected ? 'border-primary' : 'surface-100'}`}
        onClick={() => handleChangeSource(source)}
        aria-pressed={selected}
      >
        <div className="flex flex-column align-items-start gap-2">
          <span className="font-semibold text-sm">{label}</span>

          <small>{count === undefined ? '...' : `${count} produk`}</small>
        </div>
      </Button>
    )
  }

  // Product template
  const productTemplate = (product: Product) => {
    const cartItem = cart.find((item) => item.product.itemCode === product.itemCode)
    const vatRate = Number(product.vatRate ?? 0)
    const discount = cartItem?.effectiveDiscount ?? Number(product.discountApplied ?? 0)
    const displayPrice = cartItem?.price ?? product.price

    const hasDiscount = discount > 0 && discount < 100
    const hasMarkup = discount < 0

    const basePrice = cartItem?.basePrice ?? product.lastInvoiceBasePrice

    const showBasePrice =
      hasDiscount && basePrice != null && displayPrice != null && basePrice > displayPrice

    return (
      <div key={product.itemCode} className="col-12 p-0">
        <div className="flex align-items-center gap-3 p-3 border-bottom-1 surface-border">
          <div className="flex-1 flex flex-column gap-2">
            <span className="font-semibold text-sm text-color">{product.itemName}</span>

            <span className="text-xs text-color-secondary">{product.itemCode}</span>

            {(hasDiscount || hasMarkup) && (
              <div className="flex align-items-center flex-wrap gap-2">
                {showBasePrice && (
                  <span className="text-sm text-color-secondary line-through">
                    Rp. {formatPrice(basePrice)}
                  </span>
                )}

                {hasDiscount && <Tag severity="success" value={`Diskon ${discount}%`} />}

                {hasMarkup && <Tag severity="warning" value={`Markup ${Math.abs(discount)}%`} />}
              </div>
            )}

            <span className="font-semibold text-color">
              {displayPrice === null ? 'Harga tidak tersedia' : `Rp. ${formatPrice(displayPrice)}`}

              {product.salesUnit && ` / ${product.salesUnit}`}
            </span>

            {vatRate > 0 && (
              <small className="text-color-secondary">Belum termasuk PPN {vatRate}%</small>
            )}

            {cartItem && (
              <small className="text-primary font-medium">
                Di keranjang: {cartItem.qty} {product.salesUnit}
              </small>
            )}
          </div>

          <Button
            type="button"
            icon={cartItem ? 'pi pi-pencil' : 'pi pi-shopping-cart'}
            rounded
            outlined
            size="small"
            aria-label={`Pilih ${product.itemName}`}
            onClick={() => handleSelect(product)}
          />
        </div>
      </div>
    )
  }

  // Panel header
  const header = (
    <div className="p-panel-header flex align-items-center justify-content-between gap-3">
      <div className="flex align-items-center gap-3">
        <Avatar icon="pi pi-box" size="large" shape="square" />

        <div className="flex flex-column gap-1">
          <span className="font-semibold">Produk</span>

          <small className="text-color-secondary">Pilih item</small>
        </div>
      </div>

      {cart.length > 0 && (
        <Button
          type="button"
          label="Keranjang"
          icon="pi pi-shopping-cart"
          badge={String(cart.length)}
          onClick={() => setShowCart(true)}
        />
      )}
    </div>
  )

  return (
    <>
      <Panel headerTemplate={() => header}>
        <div className="flex flex-column gap-3">
          {createdOrderId && (
            <Message
              severity="success"
              className="w-full"
              content={
                <div className="flex align-items-center gap-3">
                  <i className="pi pi-check-circle text-2xl" />

                  <div className="flex flex-column gap-1">
                    <span className="font-semibold">Pesanan berhasil dibuat</span>

                    <span className="text-sm">Nomor pesanan: {createdOrderId}</span>

                    <small>Menunggu konfirmasi pesanan.</small>
                  </div>
                </div>
              }
            />
          )}
          {/* Search */}
          <div className="p-inputgroup">
            <span className="p-inputgroup-addon">
              <i className="pi pi-search" />
            </span>

            <InputText
              value={search}
              placeholder="Cari nama atau kode produk"
              className="w-full"
              onChange={(event) => setSearch(event.target.value)}
            />

            {search && (
              <Button
                type="button"
                icon="pi pi-times"
                severity="danger"
                outlined
                aria-label="Hapus pencarian"
                onClick={handleClear}
              />
            )}
          </div>

          {/* Price Source */}
          <div className="grid">
            <div className="col-6">
              {categoryButton('actual', 'History Pembelian', actualCount)}
            </div>

            <div className="col-6">
              {categoryButton('pricelist', 'Produk Lainnya', pricelistCount)}
            </div>
          </div>

          {/* Catalog Header */}
          <div className="flex align-items-center justify-content-between gap-3 surface-100 border-round p-3">
            <div className="flex flex-column gap-1">
              <span className="font-semibold text-sm">
                {priceSource === 'actual' ? 'History Pembelian' : 'Produk Lainnya'}
              </span>

              <small className="text-color-secondary">
                {priceSource === 'actual'
                  ? 'Produk yang pernah dibeli customer'
                  : 'Produk yang belum pernah dibeli customer'}
              </small>
            </div>

            {!loading && !active.error && (
              <span className="text-sm font-semibold white-space-nowrap">
                {meta?.total_records ?? 0} produk
              </span>
            )}
          </div>

          {/* Product List */}
          {loading ? (
            <div className="flex flex-column align-items-center gap-3 p-5">
              <ProgressSpinner
                style={{
                  width: '30px',
                  height: '30px',
                }}
                strokeWidth="4"
              />

              <small className="text-color-secondary">Memuat produk...</small>
            </div>
          ) : active.error ? (
            <Message severity="error" text="Gagal mengambil data produk." />
          ) : products.length === 0 ? (
            <Message severity="info" text="Produk tidak ditemukan." />
          ) : (
            <div
              style={{
                maxHeight: '520px',
                overflowY: 'auto',
              }}
            >
              <DataView value={products} itemTemplate={productTemplate} layout="list" />
            </div>
          )}

          {/* Pagination */}
          {totalPages > 0 && (
            <div className="flex align-items-center justify-content-between gap-2 surface-50 border-round p-2">
              <Button
                type="button"
                label="Sebelumnya"
                severity="secondary"
                outlined
                size="small"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              />

              <span className="text-sm text-color-secondary">
                Halaman {page} / {totalPages}
              </span>

              <Button
                type="button"
                label="Berikutnya"
                severity="secondary"
                outlined
                size="small"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
              />
            </div>
          )}

          {/* Temporary Cart Summary */}
          {cart.length > 0 && (
            <div className="border-top-1 surface-border pt-3 flex align-items-center justify-content-between">
              <div className="flex align-items-center gap-2">
                <i className="pi pi-shopping-cart text-primary" />

                <span className="font-semibold">Keranjang</span>
              </div>

              <span className="text-sm text-color-secondary">
                {cart.length} item · {cartTotalQty} qty
              </span>
            </div>
          )}
        </div>
      </Panel>

      {/* Price Confirmation Dialog */}
      <PriceConfirmDialog
        visible={activeDialog === 'price'}
        product={selectedProduct}
        onHide={handleCloseDialog}
        onAccept={handleAcceptPrice}
      />

      {/* Quantity Dialog */}
      <QuantityDialog {...dialogProps} />
      <CartSummary
        visible={showCart}
        cart={cart}
        notes={notes}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onHide={() => setShowCart(false)}
        onNotesChange={setNotes}
        onQtyChange={handleCartQtyChange}
        onRemove={handleRemoveFromCart}
        onSubmit={handleSubmitOrder}
      />
    </>
  )
}

export default ProductSelection
