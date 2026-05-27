const USER_KEY = 'gaokaoUser'

export function getCurrentUser() {
  const stored = localStorage.getItem(USER_KEY)
  if (stored) {
    return JSON.parse(stored)
  }
  return {
    userId: 'test-user-001',
    role: 'admin'
  }
}

export function saveCurrentUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}
