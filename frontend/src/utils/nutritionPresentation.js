export function macroEnergy(values) {
  const raw = ['protein', 'carbs', 'fat'].map(key => values?.[key])
  const completeValues = raw.every(value => value !== '' && value != null && Number.isFinite(Number(value)) && Number(value) >= 0)
  if (!completeValues) return { complete: false, completeValues: false, total: null }
  const amounts = raw.map((value, index) => Number(value) * (index === 2 ? 9 : 4))
  const total = amounts.reduce((sum, value) => sum + value, 0)
  return { completeValues, complete: total > 0, total, ...Object.fromEntries(['protein', 'carbs', 'fat'].map((key, index) => [key, total ? amounts[index] / total * 100 : 0])) }
}

export function scaledIngredientAmount(amount, factor) {
  const match = /^(\d+(?:[.,]\d+)?|½)(.*)$/.exec(amount)
  if (!match || !Number.isFinite(factor) || factor <= 0) return amount
  const value = (match[1] === '½' ? .5 : Number(match[1].replace(',', '.'))) * factor
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value)}${match[2]}`
}
