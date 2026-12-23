'use client'

import type { CustomerSelectionProps } from './types'
import { AutoComplete, type AutoCompleteCompleteEvent } from 'primereact/autocomplete'
import { Avatar } from 'primereact/avatar'
import { Button } from 'primereact/button'
import { DataView } from 'primereact/dataview'
import { Message } from 'primereact/message'
import { Panel } from 'primereact/panel'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useMemo, useState } from 'react'

import { useOrderPortal } from '@/hooks/useOrderPortal'

type Customer = {
  id: string | number
  CardCode: string
  CardName: string
  SalesName?: string | null
}

type CustomerResponse = {
  data: Customer[]
}

const CustomerSelection = ({ onSelect }: CustomerSelectionProps) => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  const { data, isLoading, isValidating, error } = useOrderPortal<CustomerResponse>(
    'customers',
    {
      page: 1,
      limit: 100,
      search: query,
      showInactive: false,
    },
    {
      keepPreviousData: false,
    }
  )

  const customers = useMemo(() => data?.data ?? [], [data])

  const loading = isLoading || search.trim() !== query

  const suggestions = useMemo(() => {
    if (!search.trim() || search.trim() !== query || isLoading || isValidating || error) {
      return []
    }

    return customers.slice(0, 5)
  }, [customers, search, query, isLoading, isValidating, error])

  const handleSearch = (event: AutoCompleteCompleteEvent) => {
    setQuery(event.query.trim())
  }

  const handleSelect = (customer: Customer) => {
    onSelect(customer)
  }

  const handleClear = () => {
    setSearch('')
    setQuery('')
  }

  const customerInfo = (customer: Customer) => (
    <div className="flex flex-column gap-1">
      <span className="font-semibold text-color">{customer.CardName}</span>

      <span className="text-sm text-color-secondary">
        {customer.CardCode}
        {customer.SalesName && ` · ${customer.SalesName}`}
      </span>
    </div>
  )

  const suggestionTemplate = (customer: Customer) => (
    <div className="flex align-items-center gap-3">
      <div className="flex-1">{customerInfo(customer)}</div>

      <i className="pi pi-chevron-right text-color-secondary" />
    </div>
  )

  const customerTemplate = (customer: Customer) => (
    <div key={String(customer.id)} className="col-12 p-0">
      <div
        className="flex align-items-center gap-3 p-3 border-bottom-1 surface-border cursor-pointer surface-0 hover:surface-100 transition-colors transition-duration-150"
        onClick={() => handleSelect(customer)}
      >
        <Avatar icon="pi pi-building" size="large" shape="square" />

        <div className="flex-1">{customerInfo(customer)}</div>

        <Button
          type="button"
          icon="pi pi-chevron-right"
          text
          rounded
          severity="secondary"
          aria-label={`Pilih ${customer.CardName}`}
          onClick={(event) => {
            event.stopPropagation()
            handleSelect(customer)
          }}
        />
      </div>
    </div>
  )

  const header = (
    <div className="flex align-items-center gap-3">
      <Avatar icon="pi pi-users" size="large" shape="square" />

      <div className="flex flex-column gap-1">
        <span className="font-semibold">Direktori Customer</span>

        <small className="text-color-secondary">Pilih akun untuk membuat sales order</small>
      </div>
    </div>
  )

  return (
    <Panel header={header}>
      <div className="flex flex-column gap-3">
        {/* Customer Search */}
        <div className="flex flex-column gap-2">
          <label htmlFor="customer-search" className="font-medium">
            Cari Customer
          </label>

          <div className="p-inputgroup">
            <span className="p-inputgroup-addon">
              <i className="pi pi-search" />
            </span>

            <AutoComplete
              inputId="customer-search"
              value={search}
              suggestions={suggestions}
              completeMethod={handleSearch}
              field="CardName"
              itemTemplate={suggestionTemplate}
              placeholder="Nama atau kode perusahaan"
              delay={300}
              minLength={1}
              scrollHeight="300px"
              autoHighlight
              className="w-full"
              inputClassName="w-full"
              onChange={(event) => {
                const value: unknown = event.value

                if (typeof value !== 'string') return

                setSearch(value)

                if (!value.trim()) {
                  setQuery('')
                }
              }}
              onSelect={(event) => {
                handleSelect(event.value)
              }}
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
        </div>

        {/* List Header */}
        <div className="flex align-items-center justify-content-between surface-100 border-round p-3">
          <span className="font-medium text-sm">Nama / Kode Customer</span>

          {!loading && !error && (
            <span className="text-sm text-color-secondary">{customers.length} customer</span>
          )}
        </div>

        {/* Customer List */}
        {loading ? (
          <div className="flex flex-column align-items-center gap-3 p-5">
            <ProgressSpinner
              style={{
                width: '30px',
                height: '30px',
              }}
              strokeWidth="4"
            />

            <small className="text-color-secondary">Memuat customer...</small>
          </div>
        ) : error ? (
          <Message severity="error" text="Gagal mengambil data customer." />
        ) : customers.length === 0 ? (
          <Message severity="info" text="Customer tidak ditemukan." />
        ) : (
          <div
            style={{
              maxHeight: '520px',
              overflowY: 'auto',
            }}
          >
            <DataView value={customers} itemTemplate={customerTemplate} layout="list" />
          </div>
        )}

        {/* Footer */}
        <small className="text-color-secondary">
          Pilih customer untuk melanjutkan ke katalog produk.
        </small>
      </div>
    </Panel>
  )
}

export default CustomerSelection
