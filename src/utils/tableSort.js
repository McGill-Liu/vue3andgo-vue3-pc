import { reactive } from 'vue'

function comparable(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'number' || typeof value === 'boolean') return value
  return String(value).toLocaleLowerCase('zh-CN')
}

export function useTableSort(defaultProp = 'createdAt', defaultOrder = 'descending') {
  const defaultSort = reactive({ prop: defaultProp, order: defaultOrder })

  function handleSortChange({ prop, order }) {
    defaultSort.prop = prop || defaultProp
    defaultSort.order = order || defaultOrder
  }

  function sortRows(rows) {
    const direction = defaultSort.order === 'ascending' ? 1 : -1
    const prop = defaultSort.prop
    return [...rows].sort((left, right) => {
      const a = comparable(left?.[prop])
      const b = comparable(right?.[prop])
      if (a === b) return Number(right?.id || 0) - Number(left?.id || 0)
      if (a === null) return 1
      if (b === null) return -1
      return (a > b ? 1 : -1) * direction
    })
  }

  return { defaultSort, handleSortChange, sortRows }
}
