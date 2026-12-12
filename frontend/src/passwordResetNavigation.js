export function consumePasswordResetSuccess(search) {
  const params = new URLSearchParams(search)
  const succeeded = params.get('password-reset') === 'success'
  if (succeeded) params.delete('password-reset')
  const query = params.toString()
  return { succeeded, search: query ? `?${query}` : '' }
}
