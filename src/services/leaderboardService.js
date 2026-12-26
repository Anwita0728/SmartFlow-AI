import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'
import { INDIAN_CITIES } from '../data/indianCities.js'

export const leaderboardService = {
  getLeaderboard(cityId, period = 'This week') {
    if (USE_MOCK_DATA) return Promise.resolve({ cityId, period, simulated: true, rankings: INDIAN_CITIES[cityId]?.contributors ?? [] })
    return apiRequest(`/api/leaderboard/${encodeURIComponent(cityId)}?period=${encodeURIComponent(period)}`)
  },
}

