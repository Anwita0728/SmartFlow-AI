import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { mockTraffic } from '../mocks/mockData.js'

export const trafficService = {
  getCities() {
    return USE_MOCK_DATA ? Promise.resolve(mockTraffic.getCities()) : apiRequest('/api/cities')
  },
  getCity(cityId) {
    return USE_MOCK_DATA ? Promise.resolve(mockTraffic.getCity(cityId)) : apiRequest(`/api/cities/${encodeURIComponent(cityId)}`)
  },
  getNetwork(cityId) {
    return USE_MOCK_DATA ? Promise.resolve(mockTraffic.getNetwork(cityId)) : apiRequest(`/api/traffic/network/${encodeURIComponent(cityId)}`)
  },
  getTrafficState(cityId) {
    return USE_MOCK_DATA ? Promise.resolve({ cityId, intersections: mockTraffic.getIntersections(cityId), network: mockTraffic.getNetwork(cityId) }) : apiRequest(`/api/traffic/state/${encodeURIComponent(cityId)}`)
  },
  updateRoad(cityId, roadId, action, body = {}) {
    if (USE_MOCK_DATA) return Promise.resolve({ accepted: true, cityId, roadId, action, simulationOnly: true })
    return apiRequest(`/api/traffic/roads/${encodeURIComponent(roadId)}/actions`, { method: 'POST', body: JSON.stringify({ cityId, action, ...body }) })
  },
}

