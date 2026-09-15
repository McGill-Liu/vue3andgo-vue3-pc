export function formatDateTime(value) {
  if (!value) return '-'
  return String(value).replace('T', ' ').replace(/Z$/, '').slice(0, 19)
}

export function dateTimeFormatter(_row, _column, value) {
  return formatDateTime(value)
}
