import { useEffect, useRef } from 'react'
import { validateRecipePhoto } from '../utils/personalRecipes.js'

export default function RecipePhotoPicker({ file, currentSrc, onChange, disabled, error }) {
  const preview = useRef(null)
  const input = useRef(null)
  const validFile = file && !validateRecipePhoto(file)
  useEffect(() => {
    const url = validFile ? URL.createObjectURL(file) : currentSrc
    if (preview.current && url) preview.current.src = url
    return () => { if (validFile) URL.revokeObjectURL(url) }
  }, [file, validFile, currentSrc])
  return <div className="recipe-photo-picker">
    <p id="recipe-photo-label">Photo de la recette (facultatif)</p>
    <div className="recipe-photo-picker-row">
      {validFile || currentSrc ? <img ref={preview} className="recipe-upload-preview" alt="Aperçu de la photo de la recette" />
        : <span className="recipe-upload-placeholder" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 12h16a8 8 0 0 1-16 0Zm1 9h14M8 3v5m4-5v5m4-5v5" /></svg></span>}
      <div className="recipe-photo-picker-content"><p className="nutrition-empty" id="recipe-photo-help">JPG ou PNG, 5 Mo maximum. Depuis votre ordinateur ou téléphone.</p><div className="nutrition-actions">
        <button type="button" className="profile-cancel-button" name="photo" disabled={disabled} onClick={() => input.current?.click()}
          aria-describedby={error ? 'recipe-photo-error' : 'recipe-photo-help'}>{validFile || currentSrc ? 'Changer la photo' : 'Ajouter une photo'}</button>
        {file && <button type="button" className="profile-cancel-button" disabled={disabled} onClick={() => { onChange(null); if (input.current) input.current.value = '' }}>Annuler le choix</button>}
      </div></div>
    </div>
    <input ref={input} className="recipe-photo-file" type="file" accept="image/jpeg,image/png" disabled={disabled} tabIndex={-1}
      aria-labelledby="recipe-photo-label" onChange={event => onChange(event.target.files?.[0] ?? null)} />
    {error && <p className="profile-field-error" id="recipe-photo-error" role="alert">{error}</p>}
  </div>
}
