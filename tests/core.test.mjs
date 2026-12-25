import test from 'node:test'
import assert from 'node:assert/strict'
import {frame,positive,rangeOf,paginate,price,dayKey} from '../src/shop/core.ts'
import {calculateGrid} from '../src/utils/gridCalculator.ts'

const sheet={pageWidthMm:152.4,pageHeightMm:101.6,photoWidthMm:31.5,photoHeightMm:39,spacingHorizontalMm:2,spacingVerticalMm:2,marginLeftMm:5,marginRightMm:5,marginTopMm:5,marginBottomMm:5,desiredCount:8}
test('four by two Indian-size prints at actual size',()=>{
 const {cells,maxCapacity}=calculateGrid(sheet)
 assert.equal(maxCapacity,8)
 assert.equal(cells.length,8)
 for(const cell of cells){
  assert.equal(cell.widthMm,31.5)
  assert.equal(cell.heightMm,39)
  assert.ok(cell.xMm>=5&&cell.yMm>=5&&cell.xMm+31.5<=147.4&&cell.yMm+39<=96.6)
 }
})
test('center small packs',()=>{
 const {cells}=calculateGrid({...sheet,desiredCount:2})
 assert.ok(Math.abs(cells[0].xMm+cells[1].xMm+31.5-152.4)<1e-8)
})
test('no clipped or phantom pages',()=>{
 assert.deepEqual(paginate(12,8),[8,4])
 assert.deepEqual(paginate(16,8),[8,8])
 assert.throws(()=>paginate(0,8))
 assert.throws(()=>paginate(8,0))
})
test('blocked grids',()=>{
 for(const bad of [{desiredCount:NaN},{desiredCount:.3},{spacingHorizontalMm:-2},{marginTopMm:102},{photoWidthMm:0},{photoHeightMm:Infinity},{photoWidthMm:150}]){
  const g=calculateGrid({...sheet,...bad})
  assert.equal(g.cells.length,0)
  assert.ok(g.warning)
 }
})
test('page ranges preserve order and repeats',()=>{
 assert.deepEqual(rangeOf('',3),[0,1,2])
 assert.deepEqual(rangeOf('3,1-2,2',3),[2,0,1,1])
 for(const bad of ['3-2','1,','-1','1-4','0','1.5'])assert.throws(()=>rangeOf(bad,3))
})
test('fit vs fill',()=>{
 assert.deepEqual(frame(2,1,4,4),[0,1,4,2])
 assert.deepEqual(frame(2,1,4,4,true),[-2,0,8,4])
})
test('rupees and paise',()=>{
 assert.equal(price(3,10.2),30.6)
 assert.equal(price(10,.1),1)
 assert.throws(()=>price(1,-1))
 assert.throws(()=>price(1.5,1))
 assert.throws(()=>positive(Infinity,100))
})
test('local date, not UTC date',()=>assert.equal(dayKey(new Date(2026,0,1,0,1)),'2026-01-01'))
import {bars} from '../src/shop/barcode.ts'
test('ignore non-grid layout settings passed by export',()=>{
 assert.equal(calculateGrid({...sheet,orientation:'landscape',showCuttingGuides:true}).maxCapacity,8)
})
test('barcode start, stop and unsupported characters',()=>{
 const widths=bars('K4')
 assert.equal(widths.length,40)
 assert.deepEqual(widths.slice(0,10),widths.slice(-10))
 assert.equal(widths.reduce((a,b)=>a+b),64)
 assert.throws(()=>bars('**'))
})
test('100 visiting cards on 10 A4 sheets',()=>{
 const g=calculateGrid({...sheet,pageWidthMm:210,pageHeightMm:297,photoWidthMm:90,photoHeightMm:50,spacingHorizontalMm:3,spacingVerticalMm:3,desiredCount:100})
 assert.equal(g.maxCapacity,10)
 assert.equal(paginate(100,g.maxCapacity).length,10)
})
