'use client'

import NavButton from '../../customers/components/NavButton'
import { AutoComplete } from 'primereact/autocomplete'
import { Button } from 'primereact/button'
import { Calendar } from 'primereact/calendar'
import { Dropdown } from 'primereact/dropdown'
import { InputNumber } from 'primereact/inputnumber'
import { InputText } from 'primereact/inputtext'
import { InputTextarea } from 'primereact/inputtextarea'
import { Message } from 'primereact/message'
import { ProgressSpinner } from 'primereact/progressspinner'
import { SelectButton } from 'primereact/selectbutton'
import { useState } from 'react'

import { useFetch } from '@/hooks/useFetch'
import { useGlobalToast } from '@/layout/context/ToastContext'
import { $api } from '@/lib/api'

interface SurveyBrand {
  id: string
  name: string
  is_active: boolean
}

interface SurveyCustomer {
  id: string | number
  CardCode: string
  CardName: string
  CntctPrsn?: string | null
  Phone1?: string | null
  Cellular?: string | null
  Address?: string | null
  City?: string | null
  IndustryC?: number | null
  subgroup?: {
    IndName: string
  } | null
}

interface SurveyVariant {
  variant: string
  price: number | null
}

interface SurveyItem {
  is_used: boolean
  variants: SurveyVariant[]
}

interface SurveyForm {
  customer_id: string | null
  customer_name: string
  segment: string
  pic_name: string
  contact_number: string
  address: string
  city: string
  survey_date: Date
  notes: string
}

const createInitialForm = (): SurveyForm => ({
  customer_id: null,
  customer_name: '',
  segment: '',
  pic_name: '',
  contact_number: '',
  address: '',
  city: '',
  survey_date: new Date(),
  notes: '',
})

const EMPTY_VARIANT: SurveyVariant = {
  variant: '',
  price: null,
}

const EMPTY_ITEM: SurveyItem = {
  is_used: false,
  variants: [],
}

const USAGE_OPTIONS = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
]

const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const InputSurveyPage = () => {
  const { showToast } = useGlobalToast()

  const [form, setForm] = useState<SurveyForm>(createInitialForm)

  const [items, setItems] = useState<Record<string, SurveyItem>>({})

  const [customerSearch, setCustomerSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Fetch active brands
  const {
    data: brandData,
    isValidating: loadingBrands,
    error: brandError,
    mutate: refreshBrands,
  } = useFetch<{ data: SurveyBrand[] }>('product-surveys/brands', { active: true })

  // Fetch customer segments
  const { data: segmentData, isValidating: loadingSegments } = useFetch<{ data: string[] }>(
    'product-surveys/segments'
  )

  // Search customers
  const { data: customerData } = useFetch<{
    data: {
      items: SurveyCustomer[]
    }
  }>('customers', {
    search: customerSearch,
    page: 1,
    per_page: 10,
  })

  const brands = (brandData?.data ?? []).filter((brand) => brand.is_active)

  const segments = segmentData?.data ?? []

  const customers = customerSearch.trim().length >= 2 ? (customerData?.data?.items ?? []) : []

  // Update form
  const updateForm = <K extends keyof SurveyForm>(key: K, value: SurveyForm[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  // Select existing customer
  const selectCustomer = (customer: SurveyCustomer) => {
    setForm((prev) => ({
      ...prev,
      customer_id: String(customer.id),
      customer_name: customer.CardName ?? '',
      segment: customer.subgroup?.IndName.trim() ?? '',
      pic_name: customer.CntctPrsn ?? '',
      contact_number: customer.Cellular || customer.Phone1 || '',
      address: customer.Address ?? '',
      city: customer.City ?? '',
    }))
  }

  // Manual customer name
  const changeCustomerName = (name: string) => {
    setForm((prev) => ({
      ...prev,
      customer_id: null,
      customer_name: name,

      ...(prev.customer_id !== null
        ? {
            segment: '',
            pic_name: '',
            contact_number: '',
            address: '',
            city: '',
          }
        : {}),
    }))
  }

  // Update product usage
  const updateUsage = (brandId: string, isUsed: boolean) => {
    setItems((prev) => {
      const item = prev[brandId] ?? EMPTY_ITEM

      return {
        ...prev,
        [brandId]: {
          is_used: isUsed,
          variants: isUsed
            ? item.variants.length > 0
              ? item.variants
              : [{ ...EMPTY_VARIANT }]
            : [],
        },
      }
    })
  }

  // Update variant or price
  const updateVariant = (brandId: string, index: number, value: Partial<SurveyVariant>) => {
    setItems((prev) => {
      const item = prev[brandId] ?? EMPTY_ITEM

      return {
        ...prev,
        [brandId]: {
          ...item,
          variants: item.variants.map((variant, i) =>
            i === index ? { ...variant, ...value } : variant
          ),
        },
      }
    })
  }

  // Add variant
  const addVariant = (brandId: string) => {
    setItems((prev) => {
      const item = prev[brandId] ?? EMPTY_ITEM

      return {
        ...prev,
        [brandId]: {
          ...item,
          variants: [...item.variants, { ...EMPTY_VARIANT }],
        },
      }
    })
  }

  // Remove variant
  const removeVariant = (brandId: string, index: number) => {
    setItems((prev) => {
      const item = prev[brandId] ?? EMPTY_ITEM

      if (item.variants.length <= 1) {
        return prev
      }

      return {
        ...prev,
        [brandId]: {
          ...item,
          variants: item.variants.filter((_, i) => i !== index),
        },
      }
    })
  }

  // Reset survey
  const resetForm = () => {
    setForm(createInitialForm())
    setItems({})
    setCustomerSearch('')
    setError('')
  }

  // Save survey
  const saveSurvey = async () => {
    if (saving) return

    setError('')

    if (!form.customer_name.trim()) {
      setError('Customer name is required.')
      return
    }

    if (form.customer_name.trim().length > 255) {
      setError('Customer name is too long.')
      return
    }

    if (loadingBrands || brandError || brands.length === 0) {
      setError('Survey products are not available.')
      return
    }

    const payload = {
      customer_id: form.customer_id,
      customer_name: form.customer_name.trim(),
      segment: form.segment.trim() || null,
      pic_name: form.pic_name.trim() || null,
      contact_number: form.contact_number.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      survey_date: formatDate(form.survey_date),
      notes: form.notes.trim() || null,

      items: brands.map((brand) => {
        const item = items[brand.id] ?? EMPTY_ITEM

        return {
          brand_id: brand.id,
          is_used: item.is_used,

          variants: item.is_used
            ? item.variants
                .map((variant) => ({
                  variant: variant.variant.trim() || null,
                  price: variant.price,
                }))
                .filter((variant) => variant.variant !== null || variant.price !== null)
            : [],
        }
      }),
    }

    setSaving(true)

    try {
      await $api('/product-surveys', {
        method: 'POST',
        body: payload,
      })

      showToast({
        severity: 'success',
        summary: 'Success',
        detail: 'Survey saved successfully',
      })

      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save survey')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card p-2 md:p-4">
      {/* Header */}
      <NavButton />
      <h5>Input Survey</h5>

      <div className="flex flex-column gap-3">
        {/* Customer Information */}
        <div className="surface-card border-1 surface-border border-round-lg p-3">
          <div className="font-semibold mb-3">Customer Information</div>

          <div className="grid">
            {/* Customer Name */}
            <div className="col-12 md:col-6 flex flex-column gap-1">
              <label htmlFor="customer-name" className="text-sm font-medium">
                Customer Name *
              </label>

              <AutoComplete
                inputId="customer-name"
                value={form.customer_name}
                suggestions={customers}
                field="CardName"
                completeMethod={(e) => setCustomerSearch(e.query)}
                onChange={(e) => {
                  if (typeof e.value === 'string') {
                    changeCustomerName(e.value)
                  } else if (e.value) {
                    selectCustomer(e.value)
                  } else {
                    changeCustomerName('')
                  }
                }}
                itemTemplate={(customer: SurveyCustomer) => (
                  <div className="flex flex-column gap-1">
                    <span className="font-medium text-sm">{customer.CardName}</span>

                    <span className="text-xs text-color-secondary">{customer.CardCode}</span>
                  </div>
                )}
                placeholder="Search or enter customer"
                minLength={2}
                delay={400}
                maxLength={255}
                disabled={saving}
                className="w-full"
                inputClassName="w-full p-inputtext-sm"
              />

              <small className="text-color-secondary">
                {form.customer_id
                  ? 'Selected from customer master'
                  : 'You can enter a customer manually'}
              </small>
            </div>

            {/* Segment */}
            <div className="col-12 md:col-6 flex flex-column gap-1">
              <label htmlFor="segment" className="text-sm font-medium">
                Segment
              </label>

              <Dropdown
                inputId="segment"
                value={form.segment || null}
                options={segments}
                onChange={(e) => updateForm('segment', e.value ?? '')}
                placeholder="Select segment"
                loading={loadingSegments}
                disabled={saving || loadingSegments}
                filter
                showClear
                className="w-full p-inputtext-sm"
              />
            </div>

            {/* PIC Name */}
            <div className="col-12 md:col-6 flex flex-column gap-1">
              <label htmlFor="pic-name" className="text-sm font-medium">
                PIC Name
              </label>

              <InputText
                id="pic-name"
                value={form.pic_name}
                onChange={(e) => updateForm('pic_name', e.target.value)}
                placeholder="PIC name"
                maxLength={100}
                disabled={saving}
                className="w-full p-inputtext-sm"
              />
            </div>

            {/* Contact Number */}
            <div className="col-12 md:col-6 flex flex-column gap-1">
              <label htmlFor="contact-number" className="text-sm font-medium">
                Contact Number
              </label>

              <InputText
                id="contact-number"
                value={form.contact_number}
                onChange={(e) => updateForm('contact_number', e.target.value)}
                placeholder="Phone number"
                inputMode="tel"
                maxLength={50}
                disabled={saving}
                className="w-full p-inputtext-sm"
              />
            </div>

            {/* Address */}
            <div className="col-12 flex flex-column gap-1">
              <label htmlFor="address" className="text-sm font-medium">
                Address
              </label>

              <InputTextarea
                id="address"
                value={form.address}
                onChange={(e) => updateForm('address', e.target.value)}
                placeholder="Customer address"
                rows={2}
                autoResize
                disabled={saving}
                className="w-full p-inputtext-sm"
              />
            </div>

            {/* City */}
            <div className="col-12 md:col-6 flex flex-column gap-1">
              <label htmlFor="city" className="text-sm font-medium">
                City
              </label>

              <InputText
                id="city"
                value={form.city}
                onChange={(e) => updateForm('city', e.target.value)}
                placeholder="City"
                maxLength={100}
                disabled={saving}
                className="w-full p-inputtext-sm"
              />
            </div>

            {/* Survey Date */}
            <div className="col-12 md:col-6 flex flex-column gap-1">
              <label htmlFor="survey-date" className="text-sm font-medium">
                Survey Date
              </label>

              <Calendar
                inputId="survey-date"
                value={form.survey_date}
                onChange={(e) => {
                  if (e.value instanceof Date) {
                    updateForm('survey_date', e.value)
                  }
                }}
                dateFormat="dd/mm/yy"
                maxDate={new Date()}
                showIcon
                readOnlyInput
                disabled={saving}
                className="w-full"
                inputClassName="w-full p-inputtext-sm"
              />
            </div>
          </div>
        </div>

        {/* Product Usage */}
        <div className="surface-card border-1 surface-border border-round-lg p-3">
          <div className="font-semibold mb-3">Product Usage</div>

          {loadingBrands && brands.length === 0 ? (
            <div className="flex justify-content-center p-3">
              <ProgressSpinner
                style={{
                  width: '30px',
                  height: '30px',
                }}
              />
            </div>
          ) : brandError ? (
            <div className="flex flex-column gap-2">
              <Message severity="error" text="Failed to load survey products." />

              <Button
                type="button"
                label="Retry"
                icon="pi pi-refresh"
                size="small"
                outlined
                onClick={() => refreshBrands()}
              />
            </div>
          ) : brands.length === 0 ? (
            <Message severity="warn" text="No active survey products." />
          ) : (
            <div className="grid align-items-start">
              {brands.map((brand) => {
                const item = items[brand.id] ?? EMPTY_ITEM

                return (
                  <div key={brand.id} className="col-12 md:col-6">
                    <div className="border-1 surface-border border-round-lg p-2 md:p-3 flex flex-column gap-2">
                      {/* Brand and Usage */}
                      <div className="flex align-items-center justify-content-between gap-2">
                        <span className="font-semibold text-sm">{brand.name}</span>

                        <SelectButton
                          value={item.is_used}
                          options={USAGE_OPTIONS}
                          optionLabel="label"
                          optionValue="value"
                          allowEmpty={false}
                          disabled={saving}
                          className="p-inputtext-sm flex-shrink-0"
                          onChange={(e) => {
                            if (typeof e.value === 'boolean') {
                              updateUsage(brand.id, e.value)
                            }
                          }}
                        />
                      </div>

                      {/* Variants */}
                      {item.is_used && (
                        <div className="flex flex-column gap-2">
                          {/* Column Labels */}
                          <div className="flex align-items-center gap-2 text-xs text-color-secondary">
                            <span className="flex-1">Variant</span>

                            <span style={{ width: '35%' }}>Price (Rp)</span>

                            <span style={{ width: '1.75rem' }} />
                          </div>

                          {/* Variant Rows */}
                          {item.variants.map((variant, i) => (
                            <div key={i} className="flex align-items-center gap-2">
                              <div className="flex-1" style={{ minWidth: 0 }}>
                                <InputText
                                  value={variant.variant}
                                  onChange={(e) =>
                                    updateVariant(brand.id, i, {
                                      variant: e.target.value,
                                    })
                                  }
                                  placeholder="Variant"
                                  maxLength={255}
                                  disabled={saving}
                                  aria-label={`${brand.name} variant ${i + 1}`}
                                  className="w-full p-inputtext-sm"
                                />
                              </div>

                              <div
                                style={{
                                  width: '35%',
                                  minWidth: 0,
                                }}
                              >
                                <InputNumber
                                  value={variant.price}
                                  onValueChange={(e) =>
                                    updateVariant(brand.id, i, {
                                      price: e.value ?? null,
                                    })
                                  }
                                  locale="id-ID"
                                  min={0}
                                  max={99999999999999}
                                  minFractionDigits={0}
                                  maxFractionDigits={0}
                                  placeholder="Price"
                                  disabled={saving}
                                  aria-label={`${brand.name} price ${i + 1}`}
                                  className="w-full"
                                  inputClassName="w-full p-inputtext-sm"
                                />
                              </div>

                              <Button
                                type="button"
                                icon="pi pi-trash"
                                severity="danger"
                                text
                                rounded
                                size="small"
                                aria-label="Remove variant"
                                disabled={saving || item.variants.length <= 1}
                                style={{
                                  width: '1.75rem',
                                  height: '2rem',
                                  flexShrink: 0,
                                  padding: 0,
                                }}
                                onClick={() => removeVariant(brand.id, i)}
                              />
                            </div>
                          ))}

                          {/* Add Variant */}
                          <div>
                            <Button
                              type="button"
                              label="Add Variant"
                              icon="pi pi-plus"
                              size="small"
                              text
                              disabled={saving}
                              className="px-0 py-1"
                              onClick={() => addVariant(brand.id)}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="surface-card border-1 surface-border border-round-lg p-3">
          <div className="flex flex-column gap-2">
            <label htmlFor="notes" className="font-semibold">
              Notes
            </label>

            <InputTextarea
              id="notes"
              value={form.notes}
              onChange={(e) => updateForm('notes', e.target.value)}
              placeholder="Additional notes"
              rows={2}
              autoResize
              disabled={saving}
              className="w-full p-inputtext-sm"
            />
          </div>
        </div>

        {/* Error */}
        {error && <Message severity="error" text={error} className="w-full" />}

        {/* Actions */}
        <div className="flex justify-content-end gap-2">
          <Button
            type="button"
            label="Reset"
            icon="pi pi-refresh"
            severity="secondary"
            outlined
            disabled={saving}
            onClick={resetForm}
          />

          <Button
            type="button"
            label="Save Survey"
            icon="pi pi-check"
            loading={saving}
            disabled={
              saving ||
              loadingBrands ||
              !!brandError ||
              brands.length === 0 ||
              !form.customer_name.trim()
            }
            className="flex-1 md:flex-none"
            onClick={saveSurvey}
          />
        </div>
      </div>
    </div>
  )
}

export default InputSurveyPage
