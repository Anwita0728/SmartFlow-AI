import { USE_MOCK_DATA } from './apiConfig.js'
import { apiRequest } from './apiClient.js'

export const voiceAssistantService = {
  query({ cityId, language, question, simulationState }, fallbackAnswer) {
    if (USE_MOCK_DATA) return Promise.resolve({ answer: fallbackAnswer, language, cityId, live: false, source: 'Frontend simulation state' })
    return apiRequest('/api/voice/query', { method: 'POST', body: JSON.stringify({ cityId, language, question, simulationState }) })
  },
  getStatus() {
    return USE_MOCK_DATA
      ? Promise.resolve({ available: true, languages: ['en-IN', 'hi-IN'], liveBackend: false })
      : apiRequest('/api/voice/status')
  },
}

