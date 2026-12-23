'use client'

import { useSalesOrderDetail } from './hooks/useSalesOrderDetail'
import OrderDetailInfo from './OrderDetailInfo'
import OrderInvoices from './OrderInvoices'
import OrderItemsList from './OrderItemsList'
import { getOrderInvoiceCoverage } from './utils'
import { Dialog } from 'primereact/dialog'
import { Message } from 'primereact/message'
import { ProgressSpinner } from 'primereact/progressspinner'

type Props = {
  visible: boolean
  orderId: string | null
  onHide: () => void
}

const OrderDetailDialog = ({ visible, orderId, onHide }: Props) => {
  const { order, isLoading, error } = useSalesOrderDetail(orderId, visible)

  const coverage = order ? getOrderInvoiceCoverage(order) : null

  return (
    <Dialog
      header={orderId ?? 'Detail Pesanan'}
      visible={visible}
      onHide={onHide}
      modal
      draggable={false}
      resizable={false}
      style={{ width: '720px' }}
      breakpoints={{
        '960px': '85vw',
        '640px': '95vw',
      }}
    >
      {isLoading ? (
        <div className="flex justify-content-center py-6">
          <ProgressSpinner
            style={{
              width: 40,
              height: 40,
            }}
          />
        </div>
      ) : error ? (
        <Message severity="error" text={error.message} className="w-full" />
      ) : !order || !coverage ? (
        <div className="text-center py-5 text-color-secondary">Pesanan tidak ditemukan</div>
      ) : (
        <div className="flex flex-column gap-3">
          {/* Informasi pelanggan dan status */}
          <OrderDetailInfo order={order} />

          {/* Faktur aktual SAP */}
          {coverage.hasInvoice && <OrderInvoices invoices={coverage.validInvoices} />}

          {/* Pesanan awal jika belum ada faktur */}
          {!coverage.hasInvoice && <OrderItemsList items={order.items} source={order.source} />}

          {/* Fallback detail faktur belum tersinkron */}
          {coverage.hasInvoice && !coverage.hasCompleteDetails && (
            <>
              <Message
                severity="info"
                text="Detail faktur belum lengkap. Menampilkan rincian pesanan awal."
                className="w-full"
              />

              <OrderItemsList title="Pesanan Awal" items={order.items} source={order.source} />
            </>
          )}

          {/* Partial invoice */}
          {coverage.hasInvoice &&
            coverage.hasCompleteDetails &&
            coverage.remainingItems.length > 0 && (
              <OrderItemsList
                title="Sisa Pesanan"
                items={coverage.remainingItems}
                source={order.source}
                isRemaining
              />
            )}

          {/* Catatan pelanggan */}
          {order.notes && (
            <div className="surface-card border-1 surface-border border-round-xl p-3">
              <div className="flex flex-column gap-2">
                <span className="text-xs uppercase font-medium text-color-secondary">
                  Catatan Pelanggan
                </span>

                <span className="text-sm" style={{ whiteSpace: 'pre-wrap' }}>
                  {order.notes}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}

export default OrderDetailDialog
