import { createContext, useContext, useEffect, useState } from 'react'
import { CITY_OPTIONS, DEFAULT_CITY_ID, INDIAN_CITIES } from '../data/indianCities.js'
import { trafficService } from '../services/trafficService.js'

const CityContext = createContext(null)

export function CityProvider({ children }) {
  const [cityId, setCityId] = useState(DEFAULT_CITY_ID)
  const [city, setCity] = useState(INDIAN_CITIES[DEFAULT_CITY_ID])
  const [cities, setCities] = useState(CITY_OPTIONS)

  useEffect(() => {
    let active = true
    trafficService.getCities()
      .then((catalog) => {
        if (!active) return
        if (Array.isArray(catalog)) setCities(catalog)
        else if (Array.isArray(catalog.cities)) setCities(catalog.cities)
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    trafficService.getCity(cityId)
      .then((loadedCity) => {
        if (active && loadedCity) setCity(loadedCity)
      })
      .catch(() => {
        if (active) setCity(INDIAN_CITIES[cityId] ?? INDIAN_CITIES[DEFAULT_CITY_ID])
      })
    return () => { active = false }
  }, [cityId])

  function selectCity(nextCityId) {
    if (!INDIAN_CITIES[nextCityId] && !cities.some((option) => option.id === nextCityId)) {
      throw new Error(`Unknown demonstration city: ${nextCityId}`)
    }
    setCityId(nextCityId)
  }

  return (
    <CityContext.Provider value={{ city, cities, setCity: selectCity }}>
      {children}
    </CityContext.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components
export function useCity() {
  const context = useContext(CityContext)
  if (!context) throw new Error('useCity must be used within CityProvider')
  return context
}
