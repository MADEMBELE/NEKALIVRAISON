/**
 * Utilitaires Géographiques et Calculs de Geofencing Anti-Fraude
 * Conforme aux spécifications du Mémoire de Recherche (§4 & §5)
 */

export interface Coordinates {
  latitude: number
  longitude: number
  accuracy?: number
}

// Coordonnées de référence pour les zones urbaines fréquentes (Dakar & Abidjan)
export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'Plateau': { lat: 14.6737, lng: -17.4331 },
  'Mermoz': { lat: 14.7088, lng: -17.4715 },
  'Almadies': { lat: 14.7431, lng: -17.5186 },
  'Maristes': { lat: 14.7258, lng: -17.4345 },
  'Yoff': { lat: 14.7601, lng: -17.4693 },
  'Colobane': { lat: 14.6987, lng: -17.4478 },
  'Medina': { lat: 14.6892, lng: -17.4523 },
  'Grand Dakar': { lat: 14.7031, lng: -17.4529 },
  'Sacré-Cœur': { lat: 14.7172, lng: -17.4681 },
  'Ouakam': { lat: 14.7231, lng: -17.4891 },
  'Guédiawaye': { lat: 14.7732, lng: -17.3912 },
  'Pikine': { lat: 14.7543, lng: -17.3965 },
  'Rufisque': { lat: 14.7167, lng: -17.2667 },
  'Cocody': { lat: 5.3533, lng: -3.9875 },
  'Plateau Abidjan': { lat: 5.3258, lng: -4.0194 },
  'Yopougon': { lat: 5.3444, lng: -4.0833 },
  'Marcory': { lat: 5.2972, lng: -3.9889 }
}

/**
 * Calcule la distance orthodromique entre deux points GPS (Formule de Haversine)
 * @returns Distance en mètres
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3 // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return Math.round(R * c)
}

/**
 * Tente d'estimer les coordonnées GPS théoriques à partir du texte de l'adresse
 */
export function estimateAddressCoordinates(addressText: string): { lat: number; lng: number } {
  const normalized = addressText.toLowerCase()
  for (const [key, coords] of Object.entries(CITY_COORDINATES)) {
    if (normalized.includes(key.toLowerCase())) {
      return coords
    }
  }
  // Coordonnées par défaut (Dakar Centre / Mermoz)
  return { lat: 14.7128, lng: -17.4682 }
}

/**
 * Vérifie si la position du livreur est conforme au Geofencing de livraison
 * Règle Mémoire §4 : Tolérance de proximité de 300 mètres
 */
export function verifyGeofence(
  courierLat: number,
  courierLng: number,
  destinationAddress: string
): { distanceMeters: number; isCompliant: boolean; message: string } {
  const destCoords = estimateAddressCoordinates(destinationAddress)
  const distance = calculateDistance(courierLat, courierLng, destCoords.lat, destCoords.lng)
  const MAX_ALLOWED_DISTANCE = 350 // Tolérance de 350m en zone urbaine

  return {
    distanceMeters: distance,
    isCompliant: distance <= MAX_ALLOWED_DISTANCE,
    message: distance <= MAX_ALLOWED_DISTANCE
      ? `Position conforme au Geofencing (${distance}m de la destination)`
      : `Écart de position détecté (${distance}m de l'adresse déclarée)`
  }
}

/**
 * Obtient la position GPS réelle du navigateur si autorisée
 */
export function getRealCurrentPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("La géolocalisation n'est pas supportée par ce navigateur."))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        })
      },
      (error) => {
        reject(error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  })
}
