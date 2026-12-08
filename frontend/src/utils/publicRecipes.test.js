import test from 'node:test'
import assert from 'node:assert/strict'
import { RECIPES } from '../dev/recipes.js'
import { resolvedRecipeMeal, recipePortionTotals } from './publicRecipes.js'
const rice = {id:20444,name:'Riz cru',state:'cru',calories:365,protein:7.13,carbs:79.95,fat:.66,source:'Contrôle fictif'}
const zucchini = {id:11477,name:'Courgette',state:'cru',calories:17,protein:1.21,carbs:3.11,fat:.32,source:'Contrôle fictif'}
const recipe = RECIPES.find(r=>r.id==='riz-courgette')
test('recipe card and detail resolve catalogue values and calculate one consumed portion without changing the source',()=>{
  const totals=recipePortionTotals(recipe,[rice,zucchini])
  assert.equal(totals.calories.value,289.5)
  assert.equal(totals.calories.partial,false)
  const one=resolvedRecipeMeal(recipe,1,[rice,zucchini])
  assert.deepEqual(one.foods.map(f=>f.grams),[70,200])
  assert.deepEqual(one.foods.map(f=>f.foodId),[20444,11477])
  assert.equal(one.foods[0].calories,365)
  assert.equal(recipe.ingredients[0][1],'140 g')
})
test('missing catalogue values remain unknown and partial rather than fabricated zero',()=>{
  const totals=recipePortionTotals(recipe,[rice])
  assert.deepEqual(totals.calories,{value:255.5,partial:true})
  assert.deepEqual(recipePortionTotals(recipe,[]).calories,{value:null,partial:false})
})
test('Ciqual fromage blanc resolves its exact reference; missing catalogue data stays unknown',()=>{
  const source=RECIPES.find(r=>r.id==='fromage-blanc-fruits')
  const meal=resolvedRecipeMeal(source,2,[{id:2000001,name:'Fromage blanc nature, 3% MG environ',calories:76.9,protein:8.03,carbs:3.46,fat:3.26}])
  assert.equal(meal.foods[0].foodId,2000001)
  assert.equal(meal.foods[0].calories,76.9)
  assert.equal(recipePortionTotals(source,[]).calories.value,null)
})
