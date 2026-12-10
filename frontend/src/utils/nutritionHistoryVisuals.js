// Display geometry only: never fills gaps or changes nutritional values.
export function sparklineSegments(days,nutrient) {
  const points=days.map((day,index)=>({index,value:day.mealCount > 0 ? day.totals[nutrient].value : null}))
  const known=points.filter(point=>point.value != null)
  if (!known.length) return []
  const minimum=Math.min(...known.map(p=>p.value)),maximum=Math.max(...known.map(p=>p.value))
  const segments=[]
  let segment=[]
  for(const point of points) {
    if(point.value == null) { if(segment.length) segments.push(segment);segment=[];continue }
    segment.push({x:6+point.index*168/Math.max(1,days.length-1),y:maximum===minimum ? 22 : 38-(point.value-minimum)*32/(maximum-minimum)})
  }
  if(segment.length) segments.push(segment)
  return segments
}
