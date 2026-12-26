import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { findConnectedRoutes } from '../data/roadNetworkSimulation.js'

export const routeService = {
  planRoute({ cityId, origin, destination, preference = 'Fastest arrival', avoidTolls = false }, simulation, city) {
    if (USE_MOCK_DATA) {
      const originId = city.intersectionIds.find((id) => city.intersections[id].name === origin) ?? 'A'
      const destinationId = city.intersectionIds.find((id) => city.intersections[id].name === destination) ?? 'F'
      return Promise.resolve({ cityId, routes: findConnectedRoutes(originId, destinationId, simulation, city, 3) })
    }
    return apiRequest('/api/routes/plan', { method: 'POST', body: JSON.stringify({ cityId, origin, destination, preference, avoidTolls }) })
  },
}

