import { OrderStatus } from './type'

type Props = {
  status: OrderStatus
}

const STEPS = [
  { value: 'pending', label: 'Order Diterima' },
  { value: 'processing', label: 'Diproses' },
  { value: 'invoiced', label: 'Faktur Terbit' },
] as const

const OrderStatusSteps = ({ status }: Props) => {
  if (status === 'cancelled' || status === 'draft') {
    return null
  }

  const activeIndex = STEPS.findIndex((step) => step.value === status)

  return (
    <div className="flex w-full py-3">
      {STEPS.map((step, index) => {
        const completed = index <= activeIndex

        return (
          <div
            key={step.value}
            className="relative flex-1 flex flex-column align-items-center gap-2"
          >
            {index < STEPS.length - 1 && (
              <div
                className={`absolute ${index < activeIndex ? 'bg-primary' : 'surface-300'}`}
                style={{
                  height: '2px',
                  top: '14px',
                  left: '50%',
                  width: '100%',
                }}
              />
            )}

            <div
              className={`relative z-1 border-circle flex align-items-center justify-content-center ${
                completed ? 'bg-primary text-primary-color' : 'surface-200 text-color-secondary'
              }`}
              style={{
                width: '30px',
                height: '30px',
              }}
            >
              {completed ? (
                <i className="pi pi-check text-sm" />
              ) : (
                <span className="text-sm">{index + 1}</span>
              )}
            </div>

            <span
              className={`text-xs text-center ${
                completed ? 'text-primary font-medium' : 'text-color-secondary'
              }`}
            >
              {step.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default OrderStatusSteps
