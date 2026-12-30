'use client'

import { SurveyUser } from '../types'
import { exportSurveyToExcel, type SurveyExportResponse } from './exportSurveyToExcel'
import { formatDate, startOfMonth } from 'date-fns'
import { Button } from 'primereact/button'
import { Calendar } from 'primereact/calendar'
import { Dialog } from 'primereact/dialog'
import { Dropdown } from 'primereact/dropdown'
import { Message } from 'primereact/message'
import { useState } from 'react'

import { useGlobalToast } from '@/layout/context/ToastContext'
import { $api } from '@/lib/api'

type Props = {
  users: SurveyUser[] | undefined
  visible: boolean
  isAdmin: boolean | undefined
  onHide: () => void
}

const ExportSurveyDialog = ({ visible, isAdmin, onHide, users }: Props) => {
  const { showToast } = useGlobalToast()
  const [userId, setUserId] = useState<string | null>(null)
  const [dateFrom, setDateFrom] = useState<Date | null>(startOfMonth(new Date()))
  const [dateTo, setDateTo] = useState<Date | null>(new Date())

  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  const handleHide = () => {
    if (exporting) return

    setError('')
    onHide()
  }

  const handleExport = async () => {
    setError('')

    if (!dateFrom || !dateTo) {
      setError('Start date and end date are required.')
      return
    }

    if (dateFrom > dateTo) {
      setError('Start date cannot be after end date.')
      return
    }

    try {
      setExporting(true)

      const params = new URLSearchParams({
        date_from: formatDate(dateFrom, 'yyyy-MM-dd'),
        date_to: formatDate(dateTo, 'yyyy-MM-dd'),
      })

      if (isAdmin && userId) {
        params.set('user_id', userId)
      }

      const response = await $api<SurveyExportResponse>(
        `/product-surveys/export?${params.toString()}`,
        {
          method: 'GET',
        }
      )

      const { items, brands } = response.data

      if (!items.length) {
        setError('No survey data found for the selected period.')
        return
      }

      exportSurveyToExcel(items, brands)

      showToast({
        severity: 'success',
        summary: 'Export Successful',
        detail: `${items.length} customers exported.`,
      })

      onHide()
    } catch (error) {
      console.error('Export survey:', error)

      setError(error instanceof Error ? error.message : 'Failed to export surveys.')
    } finally {
      setExporting(false)
    }
  }

  const footer = (
    <div className="flex justify-content-end gap-2">
      <Button
        label="Cancel"
        severity="secondary"
        outlined
        disabled={exporting}
        onClick={handleHide}
      />

      <Button
        label="Export Excel"
        icon="pi pi-file-excel"
        severity="success"
        loading={exporting}
        onClick={handleExport}
      />
    </div>
  )

  return (
    <Dialog
      header="Export Product Survey"
      visible={visible}
      onHide={handleHide}
      footer={footer}
      style={{ width: '480px' }}
      breakpoints={{ '575px': '95vw' }}
      draggable={false}
      resizable={false}
      closable={!exporting}
      closeOnEscape={!exporting}
      modal
    >
      <div className="flex flex-column gap-3">
        {isAdmin && (
          <div className="flex flex-column gap-2">
            <label htmlFor="export-user" className="font-medium">
              Surveyed By
            </label>

            <Dropdown
              inputId="export-user"
              value={userId}
              options={users}
              optionLabel="name"
              optionValue="id"
              placeholder="All Users"
              onChange={(e) => setUserId(e.value ?? null)}
              disabled={exporting}
              filter
              showClear
              className="w-full"
            />
          </div>
        )}

        <div className="grid">
          <div className="col-6">
            <div className="flex flex-column gap-2">
              <label htmlFor="export-date-from" className="font-medium">
                Start Date
              </label>

              <Calendar
                inputId="export-date-from"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.value ?? null)}
                dateFormat="dd/mm/yy"
                maxDate={dateTo ?? undefined}
                disabled={exporting}
                showIcon
                readOnlyInput
                className="w-full"
              />
            </div>
          </div>

          <div className="col-6">
            <div className="flex flex-column gap-2">
              <label htmlFor="export-date-to" className="font-medium">
                End Date
              </label>

              <Calendar
                inputId="export-date-to"
                value={dateTo}
                onChange={(e) => setDateTo(e.value ?? null)}
                dateFormat="dd/mm/yy"
                minDate={dateFrom ?? undefined}
                disabled={exporting}
                showIcon
                readOnlyInput
                className="w-full"
              />
            </div>
          </div>
        </div>

        <div className="surface-100 border-round p-3">
          <div className="flex align-items-start gap-2">
            <i className="pi pi-info-circle text-color-secondary mt-1" />

            <small className="text-color-secondary line-height-3">
              Only the latest survey for each customer within the selected period will be exported.
            </small>
          </div>
        </div>

        {error && <Message severity="error" text={error} className="w-full" />}
      </div>
    </Dialog>
  )
}

export default ExportSurveyDialog
