import OrderPricing from './OrderPricing'
import OrderPricingSummary from './OrderPricingSummary'
import type { OrderItem, SalesOrder } from './type'
import { getOrderItemPricing } from './utils'
import { Divider } from 'primereact/divider'
import { Tag } from 'primereact/tag'

type Props = {
  items: OrderItem[]
  source: SalesOrder['source']
  title?: string
  isRemaining?: boolean
}

const OrderItemsList = ({
  items,
  source,
  title = 'Rincian Pesanan',
  isRemaining = false,
}: Props) => {
  const lines = items.map(getOrderItemPricing)

  const hasPricing =
    lines.length > 0 &&
    lines.every((line) => line.subtotal != null && line.vatAmount != null && line.total != null)

  const emptyMessage =
    source === 'sap'
      ? 'Baris item belum tersinkron dari sistem. Yang tampil baru header dokumennya.'
      : 'Belum ada item pada pesanan ini.'

  return (
    <div className="surface-card border-1 surface-border border-round-xl p-3">
      <div className="flex align-items-center justify-content-between flex-wrap gap-2">
        <span className="font-semibold text-sm">{title}</span>

        {isRemaining && (
          <Tag
            value="Belum Difakturkan"
            severity="warning"
            rounded
            className="white-space-nowrap flex-shrink-0"
          />
        )}
      </div>

      {items.map((item, index) => {
        const pricing = lines[index]

        return (
          <div key={`${item.product.itemCode}-${index}`}>
            <Divider />

            <div className="flex flex-column gap-3 py-2">
              {/* Product header */}
              <div className="flex align-items-start justify-content-between gap-3">
                <div className="flex align-items-center gap-3 min-w-0">
                  <div
                    className="surface-100 border-round-lg flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: '40px',
                      height: '40px',
                    }}
                  >
                    <i className="pi pi-box text-color-secondary" />
                  </div>

                  <div className="flex flex-column gap-1 min-w-0">
                    <span className="font-semibold text-sm">{item.product.itemName}</span>

                    <span className="text-xs text-color-secondary">{item.product.itemCode}</span>
                  </div>
                </div>

                <span className="text-sm font-bold white-space-nowrap">×{pricing.qty}</span>
              </div>

              {/* Pricing */}
              {pricing.netPrice != null && (
                <OrderPricing pricing={pricing} unit={item.product.salesUnit} />
              )}
            </div>
          </div>
        )
      })}

      {items.length === 0 && (
        <div className="text-sm text-color-secondary py-3">{emptyMessage}</div>
      )}

      {/* Ringkasan pesanan */}
      {hasPricing && (
        <>
          <Divider />

          <OrderPricingSummary
            lines={lines}
            totalLabel={isRemaining ? 'Estimasi Sisa Pesanan' : 'Estimasi Total'}
          />
        </>
      )}
    </div>
  )
}

export default OrderItemsList
