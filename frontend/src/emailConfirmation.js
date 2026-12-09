import { writeApi } from './api.js'

export async function resendEmailConfirmation() {
  try {
    await writeApi('/me/email-confirmation/resend', {})
    return { success: true, message: 'Un nouvel e-mail de confirmation a été envoyé.' }
  } catch (error) {
    if (error.status === 409) {
      return { verified: true, message: 'Votre adresse e-mail est déjà vérifiée.' }
    }
    if (error.status === 429) {
      return { message: 'Patientez au moins 60 secondes entre deux demandes.' }
    }
    return { message: 'Le renvoi a échoué. Réessayez dans un instant.' }
  }
}
