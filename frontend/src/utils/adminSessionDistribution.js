const colors = ['#ff781f', '#4285f4', '#3fba72', '#a16ae8', '#e3b74e', '#51bfc9']

export function sessionDistributionModel(rows) {
  if (!Array.isArray(rows) || rows.some(row => typeof row?.category !== 'string'
    || !row.category.trim() || !Number.isSafeInteger(row.count) || row.count <= 0)) return null
  if (new Set(rows.map(({ category }) => category)).size !== rows.length) return null
  const total = rows.reduce((sum, { count }) => sum + count, 0)
  if (!Number.isSafeInteger(total)) return null

  let offset = 0
  return { total, segments: rows.map(({ category, count }, index) => {
    const fraction = count / total
    const segment = { category, count, fraction, offset, color: colors[index % colors.length] }
    offset += fraction
    return segment
  }) }
}

