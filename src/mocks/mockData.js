import { INDIAN_CITIES } from '../data/indianCities.js'

export const mockTraffic = {
  getCities: () => ({ cities: Object.values(INDIAN_CITIES).map((city) => ({ id: city.id, name: city.name, state: city.state })) }),
  getCity: (cityId) => INDIAN_CITIES[cityId] ?? INDIAN_CITIES.lucknow,
  getNetwork: (cityId) => INDIAN_CITIES[cityId]?.roadSegments ?? INDIAN_CITIES.lucknow.roadSegments,
  getIntersections: (cityId) => INDIAN_CITIES[cityId]?.intersections ?? INDIAN_CITIES.lucknow.intersections,
}

export const mockWeather = (cityId) => {
  const city = INDIAN_CITIES[cityId] ?? INDIAN_CITIES.lucknow
  return { cityId: city.id, cityName: city.name, temperatureC: city.weather.temperatureC, condition: city.weather.condition, advisory: city.weather.advisory, dataSource: 'Simulated mock weather', live: false }
}

export const mockAmbulancePriority = (cityId) => ({
  cityId,
  active: false,
  vehicleType: 'Ambulance',
  status: 'Standby',
  direction: null,
  route: [],
  dataSource: 'Simulated ambulance mock',
})

export const mockVehicleDetection = (cityId) => ({
  cityId,
  cameraId: 'SIM-CAM-01',
  detectedVehicles: {
    cars: 12,
    motorcycles: 18,
    scooters: 9,
    autoRickshaws: 7,
    eRickshaws: 5,
    buses: 3,
    ambulances: 1,
  },
  timestamp: new Date().toISOString(),
  live: false,
  source: 'Mock YOLOv8n demonstration',
})

