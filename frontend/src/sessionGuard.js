// Only the latest session operation may change the authenticated identity.
export function createSessionGuard() {
  let version = 0
  let pendingMutations = 0
  function begin() {
    const operationVersion = ++version
    return () => operationVersion === version
  }
  return {
    begin,
    beginRefresh() {
      return pendingMutations === 0 ? begin() : null
    },
    beginMutation() {
      pendingMutations++
      return { isCurrent: begin(), finish() { pendingMutations-- } }
    },
    invalidate() { version++ },
  }
}
