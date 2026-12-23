'use client'

import { Button } from 'primereact/button'
import { Calendar } from 'primereact/calendar'

type Props = {
  dateFrom: Date | null
  dateTo: Date | null
  onDateFromChange: (value: Date | null) => void
  onDateToChange: (value: Date | null) => void
  onClear: () => void
}

const OrderDateFilter = ({
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onClear,
}: Props) => {
  return (
    <div className="surface-card border-1 surface-border border-round-lg p-3">
      <div className="flex align-items-center justify-content-between mb-3">
        <div className="flex align-items-center gap-2">
          <i className="pi pi-calendar" />
          <span className="font-semibold">Filter tanggal</span>
        </div>

        {(dateFrom || dateTo) && (
          <Button label="Reset" icon="pi pi-times" text size="small" onClick={onClear} />
        )}
      </div>

      <div className="grid">
        <div className="col-12 md:col-6">
          <div className="flex flex-column gap-2">
            <label className="text-sm text-color-secondary">Dari tanggal</label>

            <Calendar
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.value ?? null)}
              maxDate={dateTo ?? undefined}
              dateFormat="dd/mm/yy"
              placeholder="Semua tanggal"
              showIcon
              readOnlyInput
              className="w-full"
            />
          </div>
        </div>

        <div className="col-12 md:col-6">
          <div className="flex flex-column gap-2">
            <label className="text-sm text-color-secondary">Sampai tanggal</label>

            <Calendar
              value={dateTo}
              onChange={(e) => onDateToChange(e.value ?? null)}
              minDate={dateFrom ?? undefined}
              dateFormat="dd/mm/yy"
              placeholder="Semua tanggal"
              showIcon
              readOnlyInput
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderDateFilter
