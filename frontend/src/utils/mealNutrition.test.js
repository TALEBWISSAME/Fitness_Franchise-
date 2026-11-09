import test from 'node:test'
import assert from 'node:assert/strict'
import { nutritionTotals, dayTotals, recipeMeal, mealPayload, validateFoods, consumedTotals, mealsWithoutNutrition } from './mealNutrition.js'
import { RECIPES } from '../dev/recipes.js'

test('150 grams at fictitious 120 kcal/100g yields 180 without treating missing macros as zero', () => {
  const totals=nutritionTotals([{ grams:150, calories:120, protein:null, carbs:0, fat:'' }])
  assert.equal(totals.calories.value,180)
  assert.equal(totals.protein.value,null)
  assert.equal(totals.carbs.value,0)
  assert.equal(totals.fat.value,null)
})

test('prepared dish of 579 kcal contributes 289.5 for one of two portions without changing grams', () => {
  const foods=[{grams:140,calories:365},{grams:400,calories:17}]
  assert.equal(nutritionTotals(foods).calories.value,579)
  assert.equal(consumedTotals(foods,2,1).calories.value,289.5)
  assert.equal(dayTotals([{foods,portions:2,consumedPortions:1}]).calories.value,289.5)
  assert.equal(dayTotals([{foods,portions:2}]).calories.value,579)
  assert.equal(foods[0].grams,140)
})

test('day uses authoritative consumed totals and flags meals without any known value', () => {
  const foods=[{grams:140,calories:365},{grams:400,calories:17}]
  const meal={foods,totals:consumedTotals(foods,2,1)}
  assert.equal(dayTotals([meal]).calories.value,289.5)
  assert.equal(mealsWithoutNutrition([meal,{foods:[]}]),1)
  assert.equal(dayTotals([meal,{foods:[]}]).calories.partial,true)
  assert.ok(validateFoods({portions:2,consumedPortions:3,foods:[]}).consumedPortions)
  assert.ok(validateFoods({portions:2,consumedPortions:0,foods:[]}).consumedPortions)
})
test('partial totals are independent per nutrient and include legacy meals as unknown', () => {
  const meals=[{foods:[{grams:150,calories:120,protein:10}]},{foods:[]}]
  assert.deepEqual(dayTotals(meals).calories,{value:180,partial:true})
  assert.equal(dayTotals(meals).fat.value,null)
  assert.equal(dayTotals([]).calories.value,0)
  assert.equal(nutritionTotals([]).calories.value,null)
})
test('recipes scale grams for selected portions, without fabricating nutritional values', () => {
  const one=recipeMeal(RECIPES[0],1),four=recipeMeal(RECIPES[0],4)
  assert.equal(one.recipeId, RECIPES[0].id)
  assert.equal(mealPayload({ ...one, type: 'LUNCH', date: '2026-11-09' }).recipeId, RECIPES[0].id)
  assert.deepEqual(one.foods.map(f=>f.grams),[125,70,100])
  assert.deepEqual(four.foods.map(f=>f.grams),[500,280,400])
  assert.ok(one.foods.every(f=>f.calories===null && f.recipeKey))
  for(const recipe of RECIPES) assert.ok(recipeMeal(recipe,2).foods.every(f=>Number.isFinite(f.grams)&&f.grams>0))
})
test('food validation and serialization preserve unknowns, zero and snapshots', () => {
  const form={name:'Fictif',type:'LUNCH',date:'2026-11-08',portions:1.1,foods:[{foodId:123,snapshotId:'saved-test',name:'Aliment fictif',grams:'150',calories:'120',protein:'',carbs:'0',fat:null}]}
  assert.deepEqual(validateFoods(form),{})
  assert.deepEqual(mealPayload(form).foods[0],{foodId:123,snapshotId:'saved-test',grams:150})
  assert.ok(validateFoods({...form,foods:[{name:'',grams:0}]} )['food-0-foodId'])
  assert.ok(validateFoods({...form,portions:0}).portions)
  assert.equal(nutritionTotals(form.foods).calories.value,180)
})
