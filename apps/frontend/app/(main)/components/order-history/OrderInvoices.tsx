import OrderPricing from './OrderPricing'
import OrderPricingSummary from './OrderPricingSummary'
import type { OrderInvoice, SapInvoiceItem } from './type'
import { formatInvoiceDate, getInvoiceItemPricing } from './utils'
import { Divider } from 'primereact/divider'

type Props = {
  invoices?: OrderInvoice[]
}

const InvoiceItemRow = ({ item }: { item: SapInvoiceItem }) => {
  const pricing = getInvoiceItemPricing(item)

  return (
    <div className="flex flex-column gap-3 py-2">
      <div className="flex align-items-start justify-content-between gap-3">
        <div className="flex flex-column gap-1 min-w-0">
          <span className="text-sm font-semibold">{item.itemName ?? '-'}</span>

          <span className="text-xs text-color-secondary">{item.itemCode ?? '-'}</span>
        </div>

        <span className="text-sm font-bold white-space-nowrap">×{pricing.qty}</span>
      </div>

      <OrderPricing pricing={pricing} unit={item.unit} />
    </div>
  )
}

const OrderInvoices = ({ invoices = [] }: Props) => {
  const validInvoices = invoices.filter((invoice) => invoice.canceled === 'N')

  if (!validInvoices.length) return null

  return (
    <div className="flex flex-column gap-3">
      {validInvoices.map((invoice) => {
        const items = invoice.items ?? []

        const lines = items.map(getInvoiceItemPricing)

        return (
          <div
            key={`${invoice.docEntry}-${invoice.docNum}`}
            className="surface-card border-1 surface-border border-round-xl p-3"
          >
            {/* Header faktur */}
            <div className="flex align-items-end justify-content-between gap-3">
              <div className="flex flex-column gap-1">
                <span className="text-xs uppercase font-medium text-color-secondary">Faktur</span>

                <span className="text-sm font-bold">{invoice.docNum}</span>
              </div>

              <span className="text-xs text-color-secondary">
                {formatInvoiceDate(invoice.docDate)}
              </span>
            </div>

            <Divider />

            {/* Detail produk */}
            {items.length > 0 ? (
              items.map((item, index) => (
                <div key={item.lineNum}>
                  {index > 0 && <Divider className="my-3" />}

                  <InvoiceItemRow item={item} />
                </div>
              ))
            ) : (
              <div className="text-sm text-color-secondary py-2">Detail produk belum tersedia.</div>
            )}

            <Divider />

            {/* Ringkasan faktur */}
            <OrderPricingSummary lines={lines} total={invoice.docTotal} totalLabel="Total Faktur" />
          </div>
        )
      })}
    </div>
  )
}

export default OrderInvoices
