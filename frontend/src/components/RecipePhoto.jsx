import { useState } from 'react'
import { RECIPES } from '../dev/recipes.js'
import { recipePhotoSources } from '../utils/recipePhotoSources.js'

export default function RecipePhoto({ recipeId, thumbnail = false, src, fallbackSrc }) {
  const sources = recipePhotoSources(RECIPES, recipeId, src, fallbackSrc)
  const sourceKey = sources.join('|')
  const [failureState, setFailureState] = useState({ key: sourceKey, index: 0 })
  if (failureState.key !== sourceKey) setFailureState({ key: sourceKey, index: 0 })
  const imageSrc = sources[failureState.index]
  const photo = RECIPES.find(recipe => recipe.id === recipeId)?.photoFile

  return <div className={`recipe-photo${thumbnail ? ' recipe-photo-thumbnail' : ''}`}>
    {imageSrc
      ? <img src={imageSrc} alt="" width={thumbnail ? 72 : 800} height={thumbnail ? 72 : 600} loading="lazy" decoding="async" onError={() => setFailureState(previous => ({ ...previous, index: Math.min(previous.index + 1, sources.length) }))} />
      : <span className="recipe-photo-placeholder" role="img" aria-label="Photo indisponible"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 12h16a8 8 0 0 1-16 0Zm1 9h14M8 3v5m4-5v5m4-5v5" /></svg></span>}
    {!thumbnail && !src && photo && imageSrc === `/images/recipes/${photo}` && <span className="recipe-photo-caption">Image générée par IA</span>}
  </div>
}
