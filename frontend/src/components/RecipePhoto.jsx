import { useState } from 'react'

const PHOTOS = {
  'poulet-riz-courgette': 'chicken-bowl',
  'poulet-tomate': 'chicken-bowl',
  'riz-courgette': 'rice-bowl',
  omelette: 'eggs',
  salade: 'salad',
  'pates-tomate': 'pasta',
  porridge: 'porridge',
  'bol-avoine': 'porridge',
  'pates-courgette': 'pasta',
  'salade-riz': 'salad',
  'omelette-tomate': 'eggs',
  'poulet-pates': 'chicken-bowl',
  'pois-chiches-courgette': 'salad',
}

export default function RecipePhoto({ recipeId, thumbnail = false, src }) {
  const [failedId, setFailedId] = useState(null)
  const photo = PHOTOS[recipeId]
  const imageSrc = src || (photo ? `/images/recipes/${photo}.webp` : null)
  return <div className={`recipe-photo${thumbnail ? ' recipe-photo-thumbnail' : ''}`}>
    {imageSrc && failedId !== imageSrc
      ? <img src={imageSrc} alt="" width="640" height="360" loading="lazy" decoding="async" onError={() => setFailedId(imageSrc)} />
      : <span className="recipe-photo-placeholder" role="img" aria-label="Photo indisponible"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 12h16a8 8 0 0 1-16 0Zm1 9h14M8 3v5m4-5v5m4-5v5" /></svg></span>}
    {!thumbnail && !src && photo && failedId !== imageSrc && <span className="recipe-photo-caption">Photo illustrative</span>}
  </div>
}
