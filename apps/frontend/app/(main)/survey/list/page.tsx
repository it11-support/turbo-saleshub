'use client'

import NavButton from '../../customers/components/NavButton'
import ExportSurveyDialog from '../components/ExportSurveyDialog'
import { Survey, SurveyDetail, SurveyResponse } from '../types'
import { Button } from 'primereact/button'
import { Calendar } from 'primereact/calendar'
import { Column } from 'primereact/column'
import { DataTable } from 'primereact/datatable'
import { Dialog } from 'primereact/dialog'
import { InputText } from 'primereact/inputtext'
import { Message } from 'primereact/message'
import { ProgressSpinner } from 'primereact/progressspinner'
import { Tag } from 'primereact/tag'
import { useState } from 'react'

import { useFetch } from '@/hooks/useFetch'
import { useAuth } from '@/layout/context/AuthContext'
import { $api } from '@/lib/api'

const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const displayDate = (value: string) => {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

const formatPrice = (value: number | null) => {
  if (value == null) return '-'

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(value)
}

const SurveyListPage = () => {
  const { isAdmin } = useAuth()

  const [page, setPage] = useState(1)
  const [rows, setRows] = useState(20)

  const [search, setSearch] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [dateFrom, setDateFrom] = useState<Date | null>(null)
  const [dateTo, setDateTo] = useState<Date | null>(null)

  const [detailVisible, setDetailVisible] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detail, setDetail] = useState<SurveyDetail | null>(null)
  const [exportVisible, setExportVisible] = useState(false)
  const { data, isValidating, error, mutate } = useFetch<SurveyResponse>('product-surveys', {
    page,
    per_page: rows,

    ...(search.trim() ? { search: search.trim() } : {}),

    ...(isAdmin && userId ? { user_id: userId } : {}),

    ...(dateFrom ? { date_from: formatDate(dateFrom) } : {}),

    ...(dateTo ? { date_to: formatDate(dateTo) } : {}),
  })

  const surveys = data?.data?.items ?? []
  const totalRecords = data?.data?.total ?? 0

  const users = data?.data.users

  const resetFilters = () => {
    setSearch('')
    setUserId(null)
    setDateFrom(null)
    setDateTo(null)
    setPage(1)
  }

  const openDetail = async (surveyId: string) => {
    if (detailLoading) return

    setDetail(null)
    setDetailError('')
    setDetailVisible(true)
    setDetailLoading(true)

    try {
      const response = await $api<{ data: SurveyDetail }>(`/product-surveys/${surveyId}`, {
        method: 'GET',
      })

      setDetail(response.data)
    } catch (error) {
      setDetailError(error instanceof Error ? error.message : 'Failed to fetch survey detail')
    } finally {
      setDetailLoading(false)
    }
  }

  const customerBody = (survey: Survey) => (
    <div className="flex flex-column gap-1">
      <span className="font-semibold">{survey.customer_name}</span>

      <span className="text-xs text-color-secondary">
        {[survey.segment, survey.city].filter(Boolean).join(' · ') || '-'}
      </span>
    </div>
  )

  const contactBody = (survey: Survey) => (
    <div className="flex flex-column gap-1">
      <span>{survey.pic_name || '-'}</span>

      {survey.contact_number && (
        <span className="text-xs text-color-secondary">{survey.contact_number}</span>
      )}
    </div>
  )

  const usageBody = (survey: Survey) => (
    <div className="flex align-items-center gap-2">
      <Tag
        value={`${survey.used_brands}/${survey.total_brands}`}
        severity={survey.used_brands > 0 ? 'success' : 'secondary'}
      />

      <span className="text-xs text-color-secondary">Used</span>
    </div>
  )

  const actionBody = (survey: Survey) => (
    <Button
      type="button"
      icon="pi pi-eye"
      severity="secondary"
      text
      rounded
      size="small"
      disabled={detailLoading}
      onClick={() => openDetail(survey.id)}
    />
  )

  const tableHeader = isAdmin && (
    <div className="flex justify-content-end align-items-center gap-2">
      <Button
        label="Export Excel"
        icon="pi pi-file-excel"
        severity="success"
        size="small"
        outlined
        onClick={() => setExportVisible(true)}
      />
    </div>
  )

  return (
    <div className="card p-3 md:p-4">
      <NavButton />
      {/* Header */}
      <div className="flex align-items-center justify-content-between gap-2 mb-3">
        <h5 className="m-0">Survey List</h5>

        <Button
          type="button"
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          size="small"
          loading={isValidating}
          aria-label="Refresh surveys"
          onClick={() => mutate()}
        />
      </div>

      {/* Filters */}
      <div className="border-1 surface-border border-round-lg p-3 mb-3">
        <div className="grid">
          <div className="col-12 md:col-6 lg:col-3">
            <div className="flex flex-column gap-1">
              <label htmlFor="survey-search" className="text-sm font-medium">
                Search
              </label>

              <span className="p-input-icon-left w-full">
                <i className="pi pi-search" />

                <InputText
                  id="survey-search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search customer..."
                  className="w-full"
                />
              </span>
            </div>
          </div>

          {/* Date From */}
          <div className="col-6 lg:col-3">
            <div className="flex flex-column gap-1">
              <label htmlFor="date-from" className="text-sm font-medium">
                Date From
              </label>

              <Calendar
                inputId="date-from"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.value instanceof Date ? e.value : null)

                  setPage(1)
                }}
                dateFormat="dd/mm/yy"
                placeholder="Start date"
                maxDate={dateTo ?? new Date()}
                showIcon
                showButtonBar
                readOnlyInput
                className="w-full"
                inputClassName="w-full"
              />
            </div>
          </div>

          {/* Date To */}
          <div className="col-6 lg:col-3">
            <div className="flex flex-column gap-1">
              <label htmlFor="date-to" className="text-sm font-medium">
                Date To
              </label>

              <Calendar
                inputId="date-to"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.value instanceof Date ? e.value : null)

                  setPage(1)
                }}
                dateFormat="dd/mm/yy"
                placeholder="End date"
                minDate={dateFrom ?? undefined}
                maxDate={new Date()}
                showIcon
                showButtonBar
                readOnlyInput
                className="w-full"
                inputClassName="w-full"
              />
            </div>
          </div>
        </div>

        <div className="flex align-items-center justify-content-between gap-2 mt-2">
          <span className="text-sm text-color-secondary">
            {totalRecords.toLocaleString()} survey records
          </span>

          <Button
            type="button"
            label="Reset Filters"
            icon="pi pi-filter-slash"
            severity="secondary"
            size="small"
            text
            onClick={resetFilters}
          />
        </div>
      </div>

      {error && (
        <Message severity="error" text="Failed to fetch surveys." className="w-full mb-3" />
      )}

      <ExportSurveyDialog
        users={users}
        visible={exportVisible}
        isAdmin={isAdmin}
        onHide={() => setExportVisible(false)}
      />

      {/* Survey Table */}
      <DataTable
        value={surveys}
        header={tableHeader}
        dataKey="id"
        loading={isValidating}
        lazy
        paginator
        first={(page - 1) * rows}
        rows={rows}
        totalRecords={totalRecords}
        rowsPerPageOptions={[10, 20, 50, 100]}
        onPage={(e) => {
          setPage(Math.floor(e.first / e.rows) + 1)
          setRows(e.rows)
        }}
        paginatorTemplate="PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
        emptyMessage="No surveys found."
        size="small"
        stripedRows
        scrollable
        tableStyle={{ minWidth: '650px' }}
      >
        <Column header="Customer" body={customerBody} style={{ minWidth: '200px' }} />

        <Column header="PIC / Contact" body={contactBody} style={{ minWidth: '150px' }} />

        {isAdmin && <Column field="user.name" header="Surveyed By" style={{ minWidth: '150px' }} />}

        <Column
          header="Survey Date"
          body={(survey: Survey) => displayDate(survey.survey_date)}
          style={{ minWidth: '120px' }}
        />

        <Column header="Product Usage" body={usageBody} style={{ minWidth: '130px' }} />

        <Column body={actionBody} style={{ width: '60px' }} frozen alignFrozen="right" />
      </DataTable>

      {/* Survey Detail */}
      <Dialog
        header="Survey Detail"
        visible={detailVisible}
        onHide={() => setDetailVisible(false)}
        style={{ width: '750px' }}
        breakpoints={{
          '960px': '85vw',
          '640px': '95vw',
        }}
        draggable={false}
        resizable={false}
        modal
      >
        {detailLoading ? (
          <div className="flex justify-content-center p-5">
            <ProgressSpinner
              style={{
                width: '35px',
                height: '35px',
              }}
            />
          </div>
        ) : detailError ? (
          <Message severity="error" text={detailError} className="w-full" />
        ) : detail ? (
          <SurveyDetailContent detail={detail} />
        ) : null}
      </Dialog>
    </div>
  )
}

const SurveyDetailContent = ({ detail }: { detail: SurveyDetail }) => {
  const customerFields = [
    {
      label: 'Segment',
      value: detail.segment,
    },
    {
      label: 'City',
      value: detail.city,
    },
    {
      label: 'PIC Name',
      value: detail.pic_name,
    },
    {
      label: 'Contact Number',
      value: detail.contact_number,
    },
  ]

  return (
    <div className="flex flex-column gap-3">
      {/* Customer Header */}
      <div className="flex flex-column gap-1">
        <h5 className="m-0">{detail.customer_name}</h5>

        <span className="text-sm text-color-secondary">
          {displayDate(detail.survey_date)}
          {' · '}
          {detail.user.name}
        </span>
      </div>

      {/* Customer Information */}
      <div className="border-1 surface-border border-round-lg p-3">
        <div className="font-semibold mb-3">Customer Information</div>

        <div className="grid">
          {customerFields.map((field) => (
            <div key={field.label} className="col-6">
              <div className="flex flex-column gap-1">
                <span className="text-xs text-color-secondary">{field.label}</span>

                <span className="text-sm font-medium" style={{ overflowWrap: 'anywhere' }}>
                  {field.value || '-'}
                </span>
              </div>
            </div>
          ))}

          <div className="col-12">
            <div className="flex flex-column gap-1">
              <span className="text-xs text-color-secondary">Address</span>

              <span className="text-sm">{detail.address || '-'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Usage */}
      <div className="flex align-items-center justify-content-between">
        <span className="font-semibold">Product Usage</span>

        <span className="text-sm text-color-secondary">
          {detail.items.filter((item) => item.is_used).length}
          {' / '}
          {detail.items.length} used
        </span>
      </div>

      <div className="grid">
        {detail.items.map((item) => (
          <div key={item.id} className="col-12 md:col-6">
            <div className="border-1 surface-border border-round-lg p-3 h-full">
              <div className="flex align-items-center justify-content-between gap-2">
                <span className="font-semibold">{item.brand.name}</span>

                <Tag
                  value={item.is_used ? 'Yes' : 'No'}
                  severity={item.is_used ? 'success' : 'secondary'}
                />
              </div>

              {item.is_used && (
                <div className="mt-3">
                  {item.variants.length > 0 ? (
                    <>
                      <div className="flex justify-content-between gap-2 pb-2 text-xs text-color-secondary">
                        <span>Variant</span>
                        <span>Price</span>
                      </div>

                      {item.variants.map((variant) => (
                        <div
                          key={variant.id}
                          className="flex align-items-center justify-content-between gap-2 py-2 border-top-1 surface-border"
                        >
                          <span
                            className="text-sm"
                            style={{
                              overflowWrap: 'anywhere',
                              minWidth: 0,
                            }}
                          >
                            {variant.variant || '-'}
                          </span>

                          <span className="text-sm font-medium white-space-nowrap">
                            {formatPrice(variant.price)}
                          </span>
                        </div>
                      ))}
                    </>
                  ) : (
                    <span className="text-sm text-color-secondary">No variants recorded.</span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Notes */}
      <div className="border-1 surface-border border-round-lg p-3">
        <div className="font-semibold mb-2">Notes</div>

        <div
          className="text-sm text-color-secondary"
          style={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
          }}
        >
          {detail.notes || 'No additional notes.'}
        </div>
      </div>
    </div>
  )
}

export default SurveyListPage
