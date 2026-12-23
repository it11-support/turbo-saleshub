import { PricingRow } from './OrderPricing'
import { formatRupiah, getPricingSummary } from './utils'
import type { ItemPricing } from './utils'
import { Divider } from 'primereact/divider'

type Props = {
  lines: ItemPricing[]
  total?: number | null
  totalLabel?: string
}

const OrderPricingSummary = ({ lines, total, totalLabel = 'Estimasi Total' }: Props) => {
  const summary = getPricingSummary(lines)

  const discountAmount = summary.discountAmount

  const hasDiscount = discountAmount != null && Math.abs(discountAmount) > 0.01

  const finalTotal = total ?? summary.total

  return (
    <div className="flex flex-column gap-2 text-sm">
      {hasDiscount && discountAmount != null && (
        <>
          <PricingRow label="Subtotal kotor" value={formatRupiah(summary.grossSubtotal)} />

          <PricingRow
            label={discountAmount > 0 ? 'Total diskon' : 'Total markup'}
            value={`${discountAmount > 0 ? '−' : '+'}${formatRupiah(Math.abs(discountAmount))}`}
          />
        </>
      )}

      {summary.subtotal != null && (
        <PricingRow
          label={hasDiscount ? 'Subtotal net' : 'Subtotal'}
          value={formatRupiah(summary.subtotal)}
        />
      )}

      {summary.vatTotal != null && (
        <PricingRow label="Total PPN" value={formatRupiah(summary.vatTotal)} />
      )}

      {finalTotal != null && (
        <>
          <Divider className="my-2" />

          <div className="flex align-items-center justify-content-between gap-3">
            <span className="font-bold">{totalLabel}</span>

            <span className="text-lg font-bold text-primary white-space-nowrap">
              {formatRupiah(finalTotal)}
            </span>
          </div>
        </>
      )}
    </div>
  )
}

export default OrderPricingSummary
