import OrderStatusSteps from './OrderStatusSteps'
import type { SalesOrder } from './type'
import { formatOrderDate, STATUS_CONFIG } from './utils'
import { Divider } from 'primereact/divider'
import { Tag } from 'primereact/tag'

type Props = {
  order: SalesOrder
}

const OrderDetailInfo = ({ order }: Props) => {
  const status = STATUS_CONFIG[order.status]

  return (
    <div className="surface-card border-1 surface-border border-round-xl p-3">
      {/* Pelanggan */}
      <div className="flex align-items-start justify-content-between gap-3">
        <div className="flex flex-column gap-1 min-w-0">
          <span className="text-xs uppercase font-medium text-color-secondary">Pelanggan</span>

          <span className="font-semibold">{order.userName}</span>

          <span className="text-sm text-color-secondary">{order.company}</span>

          <span className="text-xs text-color-secondary">{order.cardCode}</span>
        </div>

        <Tag
          value={status.label}
          severity={status.severity}
          rounded
          className="flex-shrink-0 white-space-nowrap justify-content-center"
          style={{
            minWidth: '110px',
            height: '24px',
          }}
        />
      </div>

      <Divider />

      {/* Tanggal */}
      <div className="flex justify-content-between align-items-center gap-2 text-sm">
        <span className="text-color-secondary">Tanggal Pesanan</span>

        <span className="font-medium">{formatOrderDate(order.createdAt)}</span>
      </div>

      {/* Status steps */}
      {order.status !== 'cancelled' && order.status !== 'draft' && (
        <>
          <Divider />

          <OrderStatusSteps status={order.status} />
        </>
      )}

      <Divider />

      {/* Informasi pesanan */}
      <div className="flex flex-column gap-3 text-sm">
        {order.sap?.docNum != null && (
          <div className="flex justify-content-between align-items-center gap-3">
            <span className="text-color-secondary">No. Sales Order</span>

            <span className="font-semibold">{order.sap.docNum}</span>
          </div>
        )}

        <div className="flex justify-content-between align-items-center gap-3">
          <span className="text-color-secondary">Sales</span>

          <span className="font-medium text-right">{order.salesName ?? '-'}</span>
        </div>

        {order.source === 'sales' && (
          <div className="flex justify-content-between align-items-center gap-3">
            <span className="text-color-secondary">Dibuat oleh</span>

            <span className="font-medium text-right">{order.createdByName ?? '-'}</span>
          </div>
        )}
      </div>
    </div>
  )
}

export default OrderDetailInfo
