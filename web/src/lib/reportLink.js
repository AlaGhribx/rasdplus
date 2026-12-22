/** Address of the report form, prefilled with what is already known. */
export function reportLink(values = {}) {
  const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value !== undefined && value !== '')).toString()
  return query ? `/report/new?${query}` : '/report/new'
}

const coordinate = (text, limit) => {
  const value = text?.trim() ? Number(text) : NaN
  return Math.abs(value) <= limit ? value : null
}

/** Read the same values back. The address bar is open to anyone, so whatever is invalid is ignored. */
export function readReportLink(params) {
  const lat = coordinate(params.get('lat'), 90)
  const lng = coordinate(params.get('lng'), 180)
  return {
    position: lat === null || lng === null ? null : [lat, lng],
    address: (params.get('address') ?? '').trim().slice(0, 255),
  }
}
