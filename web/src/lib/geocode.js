import { EL_OUED } from './status'

const [LAT, LNG] = EL_OUED
// Results around El Oued come first; an address elsewhere can still be found.
const VIEWBOX = [LNG - 0.3, LAT + 0.3, LNG + 0.3, LAT - 0.3].join(',')
let lastRequest = 0

/** OpenStreetMap may hold several versions of a name, as in "شارع المجاهد;Rue du Moudjahid": keep the one of the language. */
function pickVersion(name, lang) {
  const versions = name.split(';').map((version) => version.trim()).filter(Boolean)
  const [wanted, other] = lang === 'ar' ? [/\p{Script=Arabic}/u, /\p{Script=Latin}/u] : [/\p{Script=Latin}/u, /\p{Script=Arabic}/u]
  return versions.find((version) => wanted.test(version) && !other.test(version)) ?? versions.find((version) => wanted.test(version)) ?? versions[0]
}

/** "Street, district, city" from a Nominatim place asked with addressdetails=1, at most 255 characters like the API. */
export function formatAddress(place, lang) {
  const { address = {} } = place
  const parts = [
    address.road ?? address.pedestrian ?? address.footway ?? address.path,
    address.neighbourhood ?? address.quarter ?? address.suburb ?? address.residential,
    address.city ?? address.town ?? address.village ?? address.hamlet ?? address.municipality,
  ]
    .map((part) => part && pickVersion(part, lang))
    .filter(Boolean)
  const unique = parts.filter((part, index) => parts.findIndex((other) => other.toLowerCase() === part.toLowerCase()) === index)
  return (unique.join(lang === 'ar' ? '، ' : ', ') || place.display_name || '').slice(0, 255)
}

/** Best match of an address in OpenStreetMap, or null. Call it on submit only, never while typing. */
export async function searchAddress(query, lang) {
  // Nominatim allows one request per second at most.
  const wait = lastRequest + 1000 - Date.now()
  lastRequest = Math.max(Date.now(), lastRequest + 1000)
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))

  const params = new URLSearchParams({ format: 'jsonv2', addressdetails: 1, limit: 1, viewbox: VIEWBOX, 'accept-language': lang, q: query })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`Nominatim answered ${response.status}`)
  const [place] = await response.json()
  return place ? { lat: Number(place.lat), lng: Number(place.lon), address: formatAddress(place, lang) } : null
}

/** Position of the device. A failure is rejected with the translation key of its message. */
export function locateDevice() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject('gpsFailed')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      (error) => reject(error.code === error.PERMISSION_DENIED ? 'gpsDenied' : 'gpsFailed'),
      { enableHighAccuracy: true, timeout: 15000 },
    )
  })
}
