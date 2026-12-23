'use client'

import type { SalesOrder } from './type'
import { formatOrderDate, STATUS_CONFIG } from './utils'
import { Button } from 'primereact/button'
import { Divider } from 'primereact/divider'
import { Tag } from 'primereact/tag'

type Props = {
  order: SalesOrder
  onSelect: (order: SalesOrder) => void
}

const OrderCard = ({ order, onSelect }: Props) => {
  const status = STATUS_CONFIG[order.status]

  return (
    <div className="surface-card border-1 surface-border border-round-xl p-3 h-full flex flex-column gap-2">
      {/* Header */}
      <div className="flex align-items-start justify-content-between gap-2">
        <div className="flex flex-column gap-1 flex-1" style={{ minWidth: 0 }}>
          <span className="text-xs font-medium">{order.id}</span>

          <span className="font-semibold text-sm">{order.company}</span>

          <span className="text-xs text-color-secondary">{order.userName}</span>

          <span className="text-xs text-color-secondary">{order.cardCode}</span>
        </div>

        <Tag
          value={status.label}
          severity={status.severity}
          rounded
          className="flex-shrink-0 white-space-nowrap justify-content-center"
          style={{
            width: '110px',
            height: '24px',
          }}
        />
      </div>

      {/* Informasi pesanan */}
      <div className="flex flex-column gap-1 text-sm text-color-secondary mt-2">
        <span>{formatOrderDate(order.createdAt)}</span>

        <span>Sales: {order.salesName ?? '-'}</span>

        <span>Dibuat oleh: {order.createdByName ?? '-'}</span>

        <span>{order.items.length} produk</span>
      </div>

      <Divider className="my-2" />

      {/* Action */}
      <div className="flex justify-content-end mt-auto pt-2">
        <Button
          label="Lihat detail"
          icon="pi pi-chevron-right"
          iconPos="right"
          size="small"
          text
          onClick={() => onSelect(order)}
        />
      </div>
    </div>
  )
}

export default OrderCard
