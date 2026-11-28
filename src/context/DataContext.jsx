import { createContext, useContext, useMemo, useState } from 'react'
import { CAFETERIAS } from '../data/dishes.js'
import { generateDays } from '../data/generator.js'

const DataContext = createContext(null)

export const PERIODS = [
  { id: 7, label: 'Son 7 gün' },
  { id: 20, label: 'Son 4 hafta' },
  { id: 44, label: 'Tüm dönem' },
]

export function DataProvider({ children }) {
  const [cafeteriaId, setCafeteriaId] = useState(CAFETERIAS[0].id)
  const cafeteria = CAFETERIAS.find((c) => c.id === cafeteriaId)
  const allDays = useMemo(() => generateDays(cafeteria), [cafeteria])
  const value = useMemo(
    () => ({ cafeteria, cafeterias: CAFETERIAS, setCafeteriaId, allDays, today: allDays.at(-1) }),
    [cafeteria, allDays],
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside DataProvider')
  return ctx
}
