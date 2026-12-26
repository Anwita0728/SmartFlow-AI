import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { mockAmbulancePriority } from '../mocks/mockData.js'

export const ambulanceService = {
  getPriorityState(cityId) {
    return USE_MOCK_DATA ? Promise.resolve(mockAmbulancePriority(cityId)) : apiRequest(`/api/ambulance/priority/${encodeURIComponent(cityId)}`)
  },
  requestPriority(cityId, body) {
    return USE_MOCK_DATA
      ? Promise.resolve({ accepted: true, cityId, status: 'Simulated priority queued', vehicleType: 'Ambulance', ...body })
      : apiRequest('/api/ambulance/priority', { method: 'POST', body: JSON.stringify({ cityId, ...body }) })
  },
  clearPriority(cityId, requestId) {
    return USE_MOCK_DATA
      ? Promise.resolve({ accepted: true, cityId, requestId, status: 'Cleared' })
      : apiRequest(`/api/ambulance/priority/${encodeURIComponent(requestId)}/clear`, { method: 'POST', body: JSON.stringify({ cityId }) })
  },
}

