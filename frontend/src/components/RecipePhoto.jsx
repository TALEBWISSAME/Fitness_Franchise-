import { useState } from 'react'
import { RECIPES } from '../dev/recipes.js'

const PHOTOS = Object.fromEntries(RECIPES.map(recipe => [recipe.id, recipe.photoFile]))

export default function RecipePhoto({ recipeId, thumbnail = false, src }) {
  const [failedId, setFailedId] = useState(null)
  const photo = PHOTOS[recipeId]
  const imageSrc = src || (photo ? `/images/recipes/${photo}` : null)
  return <div className={`recipe-photo${thumbnail ? ' recipe-photo-thumbnail' : ''}`}>
    {imageSrc && failedId !== imageSrc
      ? <img src={imageSrc} alt="" width={thumbnail ? 72 : 800} height={thumbnail ? 72 : 600} loading="lazy" decoding="async" onError={() => setFailedId(imageSrc)} />
      : <span className="recipe-photo-placeholder" role="img" aria-label="Photo indisponible"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 12h16a8 8 0 0 1-16 0Zm1 9h14M8 3v5m4-5v5m4-5v5" /></svg></span>}
    {!thumbnail && !src && photo && failedId !== imageSrc && <span className="recipe-photo-caption">Image générée par IA</span>}
  </div>
}
