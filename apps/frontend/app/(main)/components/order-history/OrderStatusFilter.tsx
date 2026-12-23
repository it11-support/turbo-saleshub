'use client'

import { OrderStats, OrderStatusFilter as StatusFilter } from './type'
import { STATUS_CONFIG } from './utils'
import { Badge } from 'primereact/badge'
import { Button } from 'primereact/button'

type Props = {
  value: StatusFilter
  stats: OrderStats
  total: number
  onChange: (value: StatusFilter) => void
}

const FILTERS: StatusFilter[] = ['all', 'draft', 'pending', 'processing', 'invoiced', 'cancelled']

const OrderStatusFilter = ({ value, stats, total, onChange }: Props) => {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((status) => {
        const selected = value === status

        const label = status === 'all' ? 'Semua' : STATUS_CONFIG[status].label

        const count = status === 'all' ? total : (stats[status] ?? 0)

        return (
          <Button
            key={status}
            type="button"
            size="small"
            rounded
            outlined={!selected}
            severity="secondary"
            aria-pressed={selected}
            onClick={() => onChange(status)}
          >
            <span className="flex align-items-center gap-2">
              {label}
              <Badge value={count} severity="secondary" />
            </span>
          </Button>
        )
      })}
    </div>
  )
}

export default OrderStatusFilter
