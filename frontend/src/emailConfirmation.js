import { writeApi } from './api.js'

export async function resendEmailConfirmation(email) {
  try {
    await writeApi('/auth/confirm-email/resend', { email })
    return { success: true, message: 'Si cette adresse correspond à un adhérent non confirmé, un e-mail de confirmation sera envoyé. Vérifiez aussi vos courriers indésirables.' }
  } catch (error) {
    return { message: 'Le renvoi a échoué. Réessayez dans un instant.' }
  }
}
