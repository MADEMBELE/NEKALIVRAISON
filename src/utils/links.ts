export const getBaseUrl = (): string => {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    return window.location.origin
  }
  return 'http://localhost:5173'
}

export const buildBuyerUrl = (code: string): string => `${getBaseUrl()}/?view=acheteur&code=${code}`
export const buildCourierUrl = (code: string): string => `${getBaseUrl()}/?view=livreur&code=${code}`
