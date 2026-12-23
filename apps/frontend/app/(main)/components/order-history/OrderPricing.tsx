import { formatRupiah } from './utils'
import type { ItemPricing } from './utils'

type Props = {
  pricing: ItemPricing
  unit?: string | null
}

type PricingRowProps = {
  label: string
  value: string
  bold?: boolean
  className?: string
}

export const PricingRow = ({ label, value, bold = false, className = '' }: PricingRowProps) => (
  <div className={`flex justify-content-between align-items-start gap-3 ${className}`}>
    <span className={bold ? 'font-semibold' : 'text-color-secondary'}>{label}</span>

    <span
      className={`white-space-nowrap text-right ${bold ? 'font-bold' : 'font-medium'}`}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {value}
    </span>
  </div>
)

const OrderPricing = ({ pricing, unit }: Props) => {
  const hasDiscount = pricing.discount !== 0

  const unitLabel = unit ?? ''

  return (
    <div className="flex flex-column gap-2 text-sm">
      <PricingRow
        label={`${pricing.qty} ${unitLabel} × ${formatRupiah(pricing.price)}`}
        value={formatRupiah(hasDiscount ? pricing.grossSubtotal : pricing.subtotal)}
      />

      {hasDiscount && (
        <>
          <PricingRow
            label={`${pricing.discount > 0 ? 'Diskon' : 'Markup'} ${Math.abs(pricing.discount)}%`}
            value={
              pricing.discountAmount != null
                ? `${pricing.discountAmount >= 0 ? '−' : '+'}${formatRupiah(
                    Math.abs(pricing.discountAmount)
                  )}`
                : '-'
            }
          />

          <PricingRow label={`Harga net / ${unitLabel}`} value={formatRupiah(pricing.netPrice)} />

          <PricingRow label="Subtotal net" value={formatRupiah(pricing.subtotal)} />
        </>
      )}

      {(pricing.vatRate != null || pricing.vatAmount != null) && (
        <PricingRow
          label={pricing.vatRate != null ? `PPN ${pricing.vatRate}%` : 'PPN'}
          value={formatRupiah(pricing.vatAmount)}
        />
      )}

      {pricing.total != null && (
        <PricingRow label="Total item" value={formatRupiah(pricing.total)} bold className="pt-1" />
      )}
    </div>
  )
}

export default OrderPricing
