import test from 'node:test'
import assert from 'node:assert/strict'
import { sparklineSegments } from './nutritionHistoryVisuals.js'
const days=values=>values.map(value=>({mealCount:value===undefined?0:1,totals:{calories:{value:value??null}}}))
test('sparklines keep unknown days as gaps and preserve genuine zero',()=>{
 const result=sparklineSegments(days([0,10,undefined,20,null,30,40]),'calories')
 assert.deepEqual(result.map(s=>s.length),[2,1,2])
 assert.equal(result[0][0].y,38)
 assert.equal(result.at(-1).at(-1).y,6)
})
test('empty and flat histories never invent changes or mutate source',()=>{
 assert.deepEqual(sparklineSegments(days([undefined,null]),'calories'),[])
 const source=days([0,0,0]);const copy=structuredClone(source)
 assert.ok(sparklineSegments(source,'calories')[0].every(p=>p.y===22))
 assert.deepEqual(source,copy)
})
