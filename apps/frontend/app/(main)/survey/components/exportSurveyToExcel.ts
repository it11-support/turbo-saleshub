import { formatDate } from 'date-fns'
import * as XLSX from 'xlsx-js-style'

export interface SurveyExportBrand {
  id: string
  name: string
}

export interface SurveyExportVariant {
  variant: string | null
  price: number | null
}

export interface SurveyExportItem {
  brand_id: string
  is_used: boolean
  variants: SurveyExportVariant[]
}

export interface SurveyExport {
  id: string
  customer_name: string
  address: string | null
  segment: string | null
  city: string | null
  pic_name: string | null
  contact_number: string | null
  survey_date: string
  notes: string | null
  user: {
    id: string
    name: string
  }
  items: SurveyExportItem[]
}

export interface SurveyExportResponse {
  data: {
    brands: SurveyExportBrand[]
    items: SurveyExport[]
    total: number
  }
}

const formatPrice = (price: number | null) => {
  if (price == null) return '-'

  return `Rp ${new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(price)}`
}

export const exportSurveyToExcel = (data: SurveyExport[], brands: SurveyExportBrand[]) => {
  const FIRST_BRAND_COL = 4
  const HEADER_ROW_COUNT = 2
  const lastBrandCol = FIRST_BRAND_COL + brands.length * 3

  type CellValue = string | number

  // 1. Headers
  const header = ['Nama', 'Alamat', 'Segment', 'Kota']
  const subHeader = ['', '', '', '']

  brands.forEach((brand) => {
    header.push(brand.name, '', '')
    subHeader.push('Status', 'Variant', 'Harga')
  })

  header.push('Nama PIC', 'Contact PIC', 'Surveyed By', 'Survey Date', 'Notes')

  subHeader.push('', '', '', '', '')

  // 2. Column widths
  const columns = [
    { wch: 24 }, // Nama
    { wch: 25 }, // Alamat
    { wch: 15 }, // Segment
    { wch: 12 }, // Kota

    ...brands.flatMap(() => [
      { wch: 12 }, // Status
      { wch: 13 }, // Variant
      { wch: 11 }, // Harga
    ]),

    { wch: 15 }, // Nama PIC
    { wch: 16 }, // Contact PIC
    { wch: 15 }, // Surveyed By
    { wch: 12 }, // Survey Date
    { wch: 25 }, // Notes
  ]

  // 3. Initialize rows and merges
  const rows: CellValue[][] = []
  const merges: XLSX.Range[] = []

  const rowHeights: { hpt: number }[] = [{ hpt: 25 }, { hpt: 22 }]

  const addMerge = (startRow: number, endRow: number, startCol: number, endCol = startCol) => {
    if (startRow === endRow && startCol === endCol) {
      return
    }

    merges.push({
      s: {
        r: startRow,
        c: startCol,
      },
      e: {
        r: endRow,
        c: endCol,
      },
    })
  }

  // 4. Merge headers
  for (let col = 0; col < FIRST_BRAND_COL; col++) {
    addMerge(0, 1, col)
  }

  brands.forEach((_, index) => {
    const col = FIRST_BRAND_COL + index * 3

    addMerge(0, 0, col, col + 2)
  })

  for (let col = lastBrandCol; col < header.length; col++) {
    addMerge(0, 1, col)
  }

  // 5. Generate survey rows
  data.forEach((survey) => {
    const itemMap = new Map(survey.items.map((item) => [String(item.brand_id), item]))

    const rowCount = Math.max(
      1,
      ...brands.map((brand) => {
        const item = itemMap.get(String(brand.id))

        return item?.is_used ? item.variants?.length || 0 : 0
      })
    )

    const startRow = rows.length + HEADER_ROW_COUNT
    const endRow = startRow + rowCount - 1

    const surveyDate = survey.survey_date
      ? formatDate(new Date(`${survey.survey_date.slice(0, 10)}T00:00:00`), 'dd/MM/yyyy')
      : ''

    const customerValues = [
      survey.customer_name,
      survey.address || '',
      survey.segment || '',
      survey.city || '',
    ]

    const additionalValues = [
      survey.pic_name || '',
      survey.contact_number || '',
      survey.user?.name || '',
      surveyDate,
      survey.notes || '',
    ]

    // Generate physical Excel rows
    for (let index = 0; index < rowCount; index++) {
      const isFirstRow = index === 0

      const row: CellValue[] = customerValues.map((value) => (isFirstRow ? value : ''))

      brands.forEach((brand) => {
        const item = itemMap.get(String(brand.id))

        // Brand not surveyed
        if (!item) {
          row.push('', '', '')
          return
        }

        // Brand not used
        if (!item.is_used) {
          row.push(isFirstRow ? 'TIDAK PAKAI' : '', '', '')

          return
        }

        // Brand used
        const variant = item.variants?.[index]

        row.push(
          isFirstRow ? 'PAKAI' : '',

          variant ? variant.variant?.replace(/\s+/g, ' ').trim() || '-' : '',

          variant ? formatPrice(variant.price) : ''
        )
      })

      row.push(...additionalValues.map((value) => (isFirstRow ? value : '')))

      rows.push(row)
    }

    // Merge customer information
    for (let col = 0; col < FIRST_BRAND_COL; col++) {
      addMerge(startRow, endRow, col)
    }

    // Merge brand columns
    brands.forEach((brand, index) => {
      const col = FIRST_BRAND_COL + index * 3
      const item = itemMap.get(String(brand.id))

      // Status always merged
      addMerge(startRow, endRow, col)

      const variantCount = item?.is_used ? item.variants?.length || 0 : 0

      // Brand not used or no variants
      if (variantCount === 0) {
        addMerge(startRow, endRow, col + 1)
        addMerge(startRow, endRow, col + 2)

        return
      }

      // Merge remaining empty variant and price rows
      if (variantCount < rowCount) {
        const emptyStartRow = startRow + variantCount

        addMerge(emptyStartRow, endRow, col + 1)
        addMerge(emptyStartRow, endRow, col + 2)
      }
    })

    // Merge PIC, contact, surveyed by, date and notes
    for (let col = lastBrandCol; col < header.length; col++) {
      addMerge(startRow, endRow, col)
    }

    // Calculate height for merged information cells
    const mergedValues = [
      ...customerValues.map((value, index) => ({
        value,
        col: index,
      })),

      ...additionalValues.map((value, index) => ({
        value,
        col: lastBrandCol + index,
      })),
    ]

    const maxLines = Math.max(
      1,
      ...mergedValues.map(({ value, col }) => {
        const width = columns[col]?.wch || 20

        return String(value)
          .split('\n')
          .reduce((total, line) => total + Math.max(1, Math.ceil(line.length / width)), 0)
      })
    )

    const requiredHeight = maxLines * 12 + 6

    const heightPerRow = Math.min(409, Math.max(22, Math.ceil(requiredHeight / rowCount)))

    for (let index = 0; index < rowCount; index++) {
      rowHeights.push({
        hpt: heightPerRow,
      })
    }
  })

  // 6. Create worksheet
  const ws = XLSX.utils.aoa_to_sheet([header, subHeader, ...rows])

  ws['!merges'] = merges
  ws['!cols'] = columns
  ws['!rows'] = rowHeights

  // 7. Cell styles
  const border = {
    top: {
      style: 'thin',
      color: { rgb: '000000' },
    },
    bottom: {
      style: 'thin',
      color: { rgb: '000000' },
    },
    left: {
      style: 'thin',
      color: { rgb: '000000' },
    },
    right: {
      style: 'thin',
      color: { rgb: '000000' },
    },
  }

  const headerStyle = {
    fill: {
      fgColor: { rgb: '4472C4' },
    },
    font: {
      name: 'Arial',
      color: { rgb: 'FFFFFF' },
      bold: true,
      sz: 10,
    },
    alignment: {
      horizontal: 'center',
      vertical: 'center',
      wrapText: true,
    },
    border,
  }

  const bodyStyle = {
    font: {
      name: 'Arial',
      sz: 9,
    },
    border,
  }

  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

  // 8. Apply styles
  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const address = XLSX.utils.encode_cell({
        r: R,
        c: C,
      })

      if (!ws[address]) {
        ws[address] = {
          t: 's',
          v: '',
        }
      }

      const cell = ws[address]

      // Header
      if (R < HEADER_ROW_COUNT) {
        cell.s = headerStyle
        continue
      }

      let horizontal = 'center'
      let wrapText = true
      let shrinkToFit = false

      const isBrandColumn = C >= FIRST_BRAND_COL && C < lastBrandCol

      const brandColumn = isBrandColumn ? (C - FIRST_BRAND_COL) % 3 : -1

      const isStatus = brandColumn === 0
      const isVariant = brandColumn === 1
      const isPrice = brandColumn === 2

      if (isStatus) {
        wrapText = false
        shrinkToFit = true
      }

      if (isVariant) {
        horizontal = 'left'
        wrapText = false
        shrinkToFit = true
      }

      if (isPrice) {
        horizontal = 'right'
        wrapText = false
        shrinkToFit = true
      }

      cell.s = {
        ...bodyStyle,
        alignment: {
          horizontal,
          vertical: 'center',
          wrapText,
          shrinkToFit,
        },
      }
    }
  }

  // 9. Create workbook
  const wb = XLSX.utils.book_new()

  XLSX.utils.book_append_sheet(wb, ws, 'Product Survey')

  // 10. Download Excel
  XLSX.writeFile(wb, `Product Survey - ${formatDate(new Date(), 'yyyy-MM-dd HHmmss')}.xlsx`)
}
