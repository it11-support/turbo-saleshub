'use client'

import CustomerSelection from './CustomerSelection'
import ProductSelection from './ProductSelection'
import Stepper from './Stepper'
import type { Customer } from './types'
import { Avatar } from 'primereact/avatar'
import { Button } from 'primereact/button'
import { Message } from 'primereact/message'
import { Panel } from 'primereact/panel'
import { useState } from 'react'

const SalesOrderEntryPage = () => {
  const [activeStep, setActiveStep] = useState(0)

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setActiveStep(1)
  }

  const handleChangeCustomer = () => {
    setSelectedCustomer(null)
    setActiveStep(0)
  }

  return (
    <div className="p-1">
      <h5 className="mb-2">Input Order Customer</h5>

      <p className="mb-3 text-sm text-color-secondary">Buat pesanan baru untuk pelanggan.</p>

      <Message
        severity="info"
        className="w-full mb-3"
        text="Order yang dibuat di sini masuk ke daftar order customer dengan status menunggu konfirmasi, dan customer menerima notifikasi. Harga dihitung dari harga aktual customer untuk produk yang pernah dibeli, price list untuk produk baru."
      />

      <div className="mb-3">
        <Stepper activeStep={activeStep} />
      </div>

      <div className="border-top-1 surface-border pt-3 pb-4">
        {activeStep === 0 && <CustomerSelection onSelect={handleSelectCustomer} />}

        {activeStep === 1 && selectedCustomer && (
          <div className="flex flex-column gap-3">
            <Panel header="Customer Terpilih">
              <div className="flex align-items-center gap-3">
                <Avatar icon="pi pi-building" size="large" shape="square" />

                <div className="flex-1 flex flex-column gap-1">
                  <span className="font-semibold">{selectedCustomer.CardName}</span>

                  <span className="text-sm text-color-secondary">
                    {selectedCustomer.CardCode}
                    {selectedCustomer.SalesName && ` · ${selectedCustomer.SalesName}`}
                  </span>
                </div>

                <Button
                  type="button"
                  label="Ganti Customer"
                  icon="pi pi-refresh"
                  severity="secondary"
                  outlined
                  size="small"
                  onClick={handleChangeCustomer}
                />
              </div>
            </Panel>

            <ProductSelection key={selectedCustomer.CardCode} customer={selectedCustomer} />
          </div>
        )}

        {activeStep === 2 && selectedCustomer && (
          <Panel header="Review Order">{/* OrderSummary nanti di sini */}</Panel>
        )}
      </div>
    </div>
  )
}

export default SalesOrderEntryPage
