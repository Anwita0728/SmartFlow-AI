import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { mockVehicleDetection } from '../mocks/mockData.js'

export const vehicleDetectionService = {
  getLatestDetection(cityId) {
    return USE_MOCK_DATA ? Promise.resolve(mockVehicleDetection(cityId)) : apiRequest(`/api/detections/latest/${encodeURIComponent(cityId)}`)
  },
  ingestFrame(cityId, framePayload) {
    return USE_MOCK_DATA
      ? Promise.resolve({ accepted: true, cityId, source: 'Mock YOLOv8n', ...framePayload })
      : apiRequest('/api/detections', { method: 'POST', body: JSON.stringify({ cityId, ...framePayload }) })
  },
}

