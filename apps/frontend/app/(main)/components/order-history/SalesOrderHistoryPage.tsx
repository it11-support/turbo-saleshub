'use client'

import { useSalesOrders } from './hooks/useSalesOrders'
import OrderCard from './OrderCard'
import OrderDateFilter from './OrderDateFilter'
import OrderDetailDialog from './OrderDetailDialog'
import OrderStatusFilter from './OrderStatusFilter'
import type { SalesOrder, OrderStatusFilter as StatusFilter } from './type'
import { Avatar } from 'primereact/avatar'
import { Button } from 'primereact/button'
import { Message } from 'primereact/message'
import { Paginator } from 'primereact/paginator'
import { Panel } from 'primereact/panel'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useState } from 'react'

const formatDateParam = (date: Date | null) => {
  if (!date) return undefined

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const SalesOrderHistoryPage = () => {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  const [status, setStatus] = useState<StatusFilter>('all')

  const [dateFrom, setDateFrom] = useState<Date | null>(null)
  const [dateTo, setDateTo] = useState<Date | null>(null)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const { orders, pagination, stats, totalOrders, isLoading, isValidating, error, mutate } =
    useSalesOrders({
      page,
      limit,
      status,
      dateFrom: formatDateParam(dateFrom),
      dateTo: formatDateParam(dateTo),
    })

  const handleSelectOrder = (order: SalesOrder) => {
    setSelectedOrderId(order.id)
  }

  const handleStatusChange = (value: StatusFilter) => {
    setStatus(value)
    setPage(1)
  }

  const handleDateFromChange = (value: Date | null) => {
    setDateFrom(value)
    setPage(1)
  }

  const handleDateToChange = (value: Date | null) => {
    setDateTo(value)
    setPage(1)
  }

  const handleClearDate = () => {
    setDateFrom(null)
    setDateTo(null)
    setPage(1)
  }

  const header = (
    <div className="p-panel-header flex align-items-center justify-content-between gap-3">
      <div className="flex align-items-center gap-3">
        <Avatar icon="pi pi-list" size="large" shape="square" />

        <div className="flex flex-column gap-1">
          <span className="font-semibold">Riwayat Sales Order</span>

          <small className="text-color-secondary">Pantau pesanan customer dan status SAP</small>
        </div>
      </div>

      <Button
        icon="pi pi-refresh"
        outlined
        loading={isValidating}
        onClick={() => void mutate()}
        aria-label="Refresh pesanan"
      />
    </div>
  )

  return (
    <Panel headerTemplate={() => header}>
      <div className="flex flex-column gap-3">
        <OrderStatusFilter
          value={status}
          stats={stats}
          total={totalOrders}
          onChange={handleStatusChange}
        />

        <OrderDateFilter
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={handleDateFromChange}
          onDateToChange={handleDateToChange}
          onClear={handleClearDate}
        />

        {error && <Message severity="error" text={error.message} className="w-full" />}

        {isLoading ? (
          <div className="flex justify-content-center py-6">
            <ProgressSpinner style={{ width: 40, height: 40 }} />
          </div>
        ) : !error && orders.length === 0 ? (
          <div className="flex flex-column align-items-center gap-3 py-6">
            <i className="pi pi-inbox text-4xl text-color-secondary" />

            <span className="font-semibold">Tidak ada pesanan</span>

            <small className="text-color-secondary">
              Belum ada pesanan pada filter yang dipilih.
            </small>
          </div>
        ) : (
          <>
            <div className="grid">
              {orders.map((order) => (
                <div key={order.id} className="col-12 lg:col-6 xl:col-4">
                  <OrderCard order={order} onSelect={handleSelectOrder} />
                </div>
              ))}
            </div>

            {pagination && pagination.total > 0 && (
              <Paginator
                first={(page - 1) * limit}
                rows={limit}
                totalRecords={pagination.total}
                rowsPerPageOptions={[10, 20, 50]}
                onPageChange={(event) => {
                  setLimit(event.rows)
                  setPage(event.rows !== limit ? 1 : event.page + 1)
                }}
              />
            )}
          </>
        )}
      </div>
      <OrderDetailDialog
        visible={selectedOrderId !== null}
        orderId={selectedOrderId}
        onHide={() => setSelectedOrderId(null)}
      />
    </Panel>
  )
}

export default SalesOrderHistoryPage
