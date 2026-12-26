import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { INDIAN_CITIES } from '../data/indianCities.js'

export const citizenReportService = {
  getReports(cityId) {
    if (USE_MOCK_DATA) return Promise.resolve((INDIAN_CITIES[cityId]?.citizenReports ?? []).map((report) => ({ ...report, cityId, demoSample: true })))
    return apiRequest(`/api/reports?cityId=${encodeURIComponent(cityId)}`)
  },
  submitReport(cityId, report) {
    return USE_MOCK_DATA
      ? Promise.resolve({ id: `local-${Date.now()}`, cityId, ...report, status: 'In review', verification: 'pending', demoSample: false })
      : apiRequest('/api/reports', { method: 'POST', body: JSON.stringify({ cityId, ...report }) })
  },
}

