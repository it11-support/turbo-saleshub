'use client'

import NavButton from '../../customers/components/NavButton'
import { Button } from 'primereact/button'
import { Column } from 'primereact/column'
import { confirmDialog, ConfirmDialog } from 'primereact/confirmdialog'
import { DataTable } from 'primereact/datatable'
import { Dialog } from 'primereact/dialog'
import { InputSwitch } from 'primereact/inputswitch'
import { InputText } from 'primereact/inputtext'
import { Tag } from 'primereact/tag'
import { useState } from 'react'

import { useFetch } from '@/hooks/useFetch'
import { useGlobalToast } from '@/layout/context/ToastContext'
import { $api } from '@/lib/api'

interface MasterProduct {
  id: string
  name: string
  is_active: boolean
}

const INITIAL_FORM = {
  name: '',
  is_active: true,
}

const MasterProductsPage = () => {
  const { showToast } = useGlobalToast()

  const [search, setSearch] = useState('')
  const [visible, setVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState<MasterProduct | null>(null)
  const [form, setForm] = useState(INITIAL_FORM)

  const { data, isValidating, mutate } = useFetch<{
    data: MasterProduct[]
  }>('product-surveys/brands')

  const products = data?.data ?? []

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.trim().toLowerCase())
  )

  const openDialog = (product?: MasterProduct) => {
    setSelected(product ?? null)

    setForm(
      product
        ? {
            name: product.name,
            is_active: product.is_active,
          }
        : {
            ...INITIAL_FORM,
          }
    )

    setVisible(true)
  }

  const saveProduct = async () => {
    if (saving || !form.name.trim()) return

    setSaving(true)

    try {
      await $api(selected ? `/product-surveys/brands/${selected.id}` : '/product-surveys/brands', {
        method: selected ? 'PATCH' : 'POST',
        body: {
          ...form,
          name: form.name.trim(),
        },
      })

      setVisible(false)
      mutate()

      showToast({
        severity: 'success',
        summary: 'Success',
        detail: selected ? 'Product updated successfully' : 'Product added successfully',
      })
    } catch (err) {
      showToast({
        severity: 'error',
        summary: 'Failed',
        detail: err instanceof Error ? err.message : 'Something went wrong',
      })
    } finally {
      setSaving(false)
    }
  }

  const deleteProduct = (product: MasterProduct) => {
    confirmDialog({
      header: 'Delete Product',
      message: `Are you sure you want to delete ${product.name}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await $api(`/product-surveys/brands/${product.id}`, {
            method: 'DELETE',
          })

          mutate()

          showToast({
            severity: 'success',
            summary: 'Success',
            detail: 'Product deleted successfully',
          })
        } catch (err) {
          showToast({
            severity: 'error',
            summary: 'Failed',
            detail: err instanceof Error ? err.message : 'Something went wrong',
          })
        }
      },
    })
  }

  return (
    <div className="card p-4">
      <ConfirmDialog />
      <NavButton />

      <h5>Master Product</h5>

      <div className="flex flex-wrap align-items-center justify-content-between gap-3 my-3">
        <div className="p-inputgroup w-full sm:w-20rem">
          <InputText
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full"
          />

          {search && (
            <Button icon="pi pi-times" severity="secondary" onClick={() => setSearch('')} />
          )}
        </div>

        <Button
          label="Add Product"
          icon="pi pi-plus"
          className="p-button-sm border-round-md"
          onClick={() => openDialog()}
        />
      </div>

      <DataTable
        value={filteredProducts}
        dataKey="id"
        loading={isValidating}
        emptyMessage="No products found"
        sortField="name"
        sortOrder={1}
        size="small"
      >
        <Column field="name" header="Product Name" sortable />

        <Column
          field="is_active"
          header="Status"
          body={(product: MasterProduct) => (
            <Tag value={product.is_active ? 'Active' : 'Inactive'} severity="secondary" />
          )}
          style={{ width: '8rem' }}
        />

        <Column
          header="Action"
          body={(product: MasterProduct) => (
            <div className="flex align-items-center gap-1">
              <Button
                icon="pi pi-pencil"
                severity="secondary"
                text
                rounded
                size="small"
                tooltip="Edit"
                onClick={() => openDialog(product)}
              />

              <Button
                icon="pi pi-trash"
                severity="danger"
                text
                rounded
                size="small"
                tooltip="Delete"
                onClick={() => deleteProduct(product)}
              />
            </div>
          )}
          style={{ width: '8rem' }}
        />
      </DataTable>

      <Dialog
        header={selected ? 'Edit Product' : 'Add Product'}
        visible={visible}
        onHide={() => {
          if (!saving) setVisible(false)
        }}
        style={{ width: '400px' }}
        breakpoints={{ '640px': '95vw' }}
        draggable={false}
        resizable={false}
        closable={!saving}
        modal
      >
        <div className="flex flex-column gap-4 pt-2">
          <div className="flex flex-column gap-2">
            <label htmlFor="product-name" className="font-medium">
              Product Name
            </label>

            <InputText
              id="product-name"
              value={form.name}
              maxLength={100}
              disabled={saving}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              placeholder="Enter product name"
              autoFocus
            />
          </div>

          <div className="flex align-items-center justify-content-between">
            <label htmlFor="is-active" className="font-medium">
              Active
            </label>

            <InputSwitch
              inputId="is-active"
              checked={form.is_active}
              disabled={saving}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  is_active: e.value ?? false,
                }))
              }
            />
          </div>

          <div className="flex justify-content-end gap-2">
            <Button
              label="Cancel"
              severity="secondary"
              outlined
              size="small"
              disabled={saving}
              onClick={() => setVisible(false)}
            />

            <Button
              label="Save"
              icon="pi pi-check"
              size="small"
              loading={saving}
              disabled={saving || !form.name.trim()}
              onClick={saveProduct}
            />
          </div>
        </div>
      </Dialog>
    </div>
  )
}

export default MasterProductsPage
