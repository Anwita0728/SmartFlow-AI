import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { mockWeather } from '../mocks/mockData.js'

export const weatherService = {
  getWeather(cityId) {
    return USE_MOCK_DATA ? Promise.resolve(mockWeather(cityId)) : apiRequest(`/api/weather/${encodeURIComponent(cityId)}`)
  },
  getWarnings(cityId) {
    return USE_MOCK_DATA
      ? weatherService.getWeather(cityId).then((weather) => ({ cityId, live: false, warnings: [{ type: 'advisory', condition: weather.condition, message: weather.advisory }] }))
      : apiRequest(`/api/weather/${encodeURIComponent(cityId)}/warnings`)
  },
}

