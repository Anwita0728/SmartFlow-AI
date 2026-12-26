import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { findConnectedRoutes } from '../data/roadNetworkSimulation.js'
import { useTrafficSimulation } from '../pages/TrafficSimulator.jsx'
import { voiceAssistantService } from '../services/voiceAssistantService.js'

const GREETINGS = {
  en: (cityName) => `Namaste! I’m monitoring the ${cityName} demonstration network. What would you like to know?`,
  hi: (cityName) => `नमस्ते! मैं ${cityName} के ट्रैफिक सिमुलेशन पर नज़र रख रहा हूँ। आप क्या जानना चाहेंगे?`,
}
const DIRECTIONS = ['North', 'East', 'South', 'West']
const DIRECTIONS_HI = { North: 'उत्तर', East: 'पूर्व', South: 'दक्षिण', West: 'पश्चिम' }
const MAX_RESTARTS = 4

function proximityDistance(distanceKm, language = 'en') {
  if (language === 'hi') return distanceKm < 1 ? `${Math.round(distanceKm * 1000)} मीटर` : `${distanceKm.toFixed(1)} किलोमीटर`
  return distanceKm < 1 ? `${Math.round(distanceKm * 1000)} metres` : `${distanceKm.toFixed(1)} kilometres`
}

function hasTerm(query, terms) {
  return terms.some((term) => query.includes(term))
}

function answerQuestion(question, language, city, simulation) {
  const query = question.toLowerCase()
  const direction = DIRECTIONS.find((item) =>
    query.includes(item.toLowerCase()) || query.includes(DIRECTIONS_HI[item]),
  )
  const selectedDensity = direction ? simulation.densities[direction] : null
  const directionText = (value) => language === 'hi' ? DIRECTIONS_HI[value] : value
  const matchingRoad = simulation.roadNetwork.find((road) =>
    query.includes(road.name.toLowerCase()) || query.includes(road.id.toLowerCase()),
  )

  if (matchingRoad) {
    const status = matchingRoad.closed ? 'closed' : matchingRoad.status.toLowerCase()
    const detail = `${matchingRoad.currentVehicleCount}/${matchingRoad.capacity} vehicles, ${matchingRoad.density}% density, ${matchingRoad.averageSpeedKph} km/h`
    return language === 'hi'
      ? `${matchingRoad.name} सिमुलेशन में ${status} है। ${detail}। ${matchingRoad.closureReason ? `कारण: ${matchingRoad.closureReason}।` : ''}`
      : `${matchingRoad.name} is ${status} in the simulation: ${detail}.${matchingRoad.closureReason ? ` Reason: ${matchingRoad.closureReason}.` : ''}`
  }

  if (hasTerm(query, ['closure', 'closed road', 'road closed', 'सड़क बंद', 'बंद सड़क'])) {
    const closed = simulation.roadNetwork.filter((road) => road.closed || !road.available)
    const roads = closed.map((road) => road.name).join(', ')
    return language === 'hi'
      ? `${closed.length ? `सिमुलेशन में बंद सड़कें: ${roads}` : 'सिमुलेशन में कोई सड़क बंद नहीं है'}। ये प्रदर्शन स्थितियाँ हैं।`
      : `${closed.length ? `Closed roads in the simulation: ${roads}` : 'No roads are currently closed in the simulation'}. These are demonstration conditions.`
  }

  if (hasTerm(query, ['countdown', 'signal', 'green', 'yellow', 'लाइट', 'सिग्नल', 'हरा'])) {
    const phase = language === 'hi'
      ? ({ green: 'हरा', yellow: 'पीला', 'all-red': 'सभी दिशाओं के लिए लाल' }[simulation.signalPhase] ?? simulation.signalPhase)
      : simulation.signalPhase
    return language === 'hi'
      ? `${city.intersections.B.name} सिमुलेशन में ${DIRECTIONS_HI[simulation.activeDirection]} दिशा का सिग्नल ${phase} है। ${simulation.remainingTime} सेकंड शेष हैं।`
      : `At ${city.intersections.B.name}, the ${simulation.activeDirection} signal is ${phase} with ${simulation.remainingTime} seconds remaining.`
  }

  if (hasTerm(query, ['ambulance', 'emergency vehicle', 'एम्बुलेंस', 'आपातकालीन वाहन']) &&
    !hasTerm(query, ['proximity', 'nearby driver', 'approaching your road', 'ambulance alert', 'पास आ रही', 'एम्बुलेंस चेतावनी'])) {
    const journey = simulation.ambulanceJourney && !simulation.ambulanceJourney.completed
      ? simulation.ambulanceJourney
      : null
    if (!simulation.emergencyDirection && !journey) {
      return language === 'hi'
        ? 'अभी कोई एम्बुलेंस प्राथमिकता सक्रिय नहीं है। यह एक ट्रैफिक सिमुलेशन है।'
        : 'No ambulance priority is active right now in this traffic simulation.'
    }
    if (journey) {
      return language === 'hi'
        ? `${city.intersections[journey.destinationNode].name} की ओर एम्बुलेंस सिमुलेशन में चल रही है। मार्ग ${journey.routeNodes.join(' से ')} है और गति ${journey.speedKph} किलोमीटर प्रति घंटा है।`
        : `The simulated ambulance is travelling to ${city.intersections[journey.destinationNode].name} via ${journey.routeNodes.join(' to ')} at ${journey.speedKph} kilometres per hour.`
    }
    const directionName = directionText(simulation.emergencyDirection)
    const state = simulation.ambulancePending
      ? (language === 'hi' ? 'आ रही है; सुरक्षित सिग्नल बदलाव के बाद प्राथमिकता मिलेगी' : 'is approaching; priority follows safe signal clearance')
      : simulation.ambulanceGranted
        ? (language === 'hi' ? 'प्राथमिकता के साथ चौराहे से गुजर रही है' : 'has protected priority through the intersection')
        : (language === 'hi' ? 'चौराहे से सुरक्षित रूप से निकल रही है' : 'is clearing the intersection safely')
    return language === 'hi'
      ? `${directionName} दिशा से एम्बुलेंस ${state}।`
      : `The ambulance from the ${directionName} approach ${state}.`
  }

  if (hasTerm(query, ['proximity', 'nearby driver', 'approaching your road', 'ambulance alert', 'पास आ रही', 'एम्बुलेंस चेतावनी'])) {
    const alerts = Object.values(simulation.proximityAlerts).filter((alert) => alert.active)
    if (!alerts.length) {
      return language === 'hi'
        ? 'अभी किसी सिम्युलेटेड ड्राइवर के लिए एम्बुलेंस निकटता चेतावनी सक्रिय नहीं है।'
        : 'There are no active simulated driver proximity alerts right now.'
    }
    const closest = alerts.reduce((nearest, alert) => alert.distanceKm < nearest.distanceKm ? alert : nearest)
    const road = city.roadSegments.find((edge) => edge.id === closest.edgeId || edge.id === closest.roadId)?.name ?? city.intersections.B.name
    return language === 'hi'
      ? `${road} पर ${DIRECTIONS_HI[closest.direction]} दिशा से एम्बुलेंस लगभग ${proximityDistance(closest.distanceKm, language)} दूर है। कृपया सुरक्षित रूप से रास्ता दें।`
      : `An ambulance is approaching ${road} from the ${closest.direction} direction, approximately ${proximityDistance(closest.distanceKm)} away. Please safely give way.`
  }

  if (hasTerm(query, ['waterlog', 'flood', 'standing water', 'waterlogged', 'जलभराव', 'पानी भर', 'बाढ़'])) {
    const roads = simulation.roadNetwork.filter((road) => road.waterlogging).map((road) => road.name)
    return language === 'hi'
      ? `${city.name} के सिमुलेशन में जलभराव जोखिम ${roads.join(', ') || 'कोई सूचीबद्ध सड़क नहीं'} पर दिखाया गया है। यह प्रदर्शन डेटा है, वास्तविक चेतावनी नहीं।`
      : `The ${city.name} demonstration flags simulated waterlogging on ${roads.join(', ') || 'no listed roads'}. This is sample data, not a live warning.`
  }

  if (hasTerm(query, ['weather', 'rain', 'fog', 'visibility', 'मौसम', 'बारिश', 'कोहरा', 'दृश्यता'])) {
    return language === 'hi'
      ? `${city.name} के लिए सिम्युलेटेड मौसम ${city.weather.condition}, ${city.weather.temperatureC}°C है। ${city.weather.advisory}। यह लाइव मौसम फीड नहीं है।`
      : `Simulated weather for ${city.name} is ${city.weather.condition} at ${city.weather.temperatureC}°C. ${city.weather.advisory}. This is not a live weather feed.`
  }

  if (hasTerm(query, ['accident', 'incident', 'collision', 'crash', 'दुर्घटना', 'हादसा', 'घटना'])) {
    const reports = simulation.roadNetwork.filter((road) => road.accident).map((road) => road.name)
    return language === 'hi'
      ? `${city.name} के डेमो में ${reports.length ? reports.join(' और ') : 'कोई सूचीबद्ध स्थान नहीं'} पर दुर्घटना प्रतिक्रिया अभ्यास है। ये काल्पनिक उदाहरण हैं, वास्तविक घटनाएँ नहीं।`
      : `${city.name} has ${reports.length ? `a simulated accident-response drill at ${reports.join(' and ')}` : 'no listed simulated accident drill'}. These are fictional examples, not real incidents.`
  }

  if (hasTerm(query, ['route', 'routes', 'alternative', 'रूट', 'मार्ग', 'वैकल्पिक'])) {
    const routes = findConnectedRoutes('A', 'F', simulation, city, 3)
    const routeSummary = routes.map((route) =>
      `${route.nodes.join(' → ')}: ${route.minutes.toFixed(1)} min, ${route.distanceKm.toFixed(1)} km`,
    ).join('; ')
    return language === 'hi'
      ? `${city.name} के उपलब्ध सिम्युलेटेड मार्ग: ${routeSummary || 'कोई उपलब्ध मार्ग नहीं'}।`
      : `Available simulated routes for ${city.name}: ${routeSummary || 'no available route'}.`
  }

  if (hasTerm(query, ['density', 'traffic', 'congestion', 'queue', 'जाम', 'यातायात', 'घनत्व', 'भीड़'])) {
    if (direction && selectedDensity != null) {
      return language === 'hi'
        ? `${DIRECTIONS_HI[direction]} दिशा में वर्तमान सिम्युलेटेड ट्रैफिक घनत्व ${selectedDensity}% है।`
        : `Current simulated traffic density on the ${direction} approach is ${selectedDensity}%.`
    }
    const densities = DIRECTIONS
      .map((item) => `${directionText(item)} ${simulation.densities[item]}%`)
      .join(', ')
    return language === 'hi'
      ? `वर्तमान सिम्युलेटेड ट्रैफिक घनत्व: ${densities}।`
      : `Current simulated traffic density: ${densities}.`
  }

  const densities = DIRECTIONS
    .map((item) => `${directionText(item)} ${simulation.densities[item]}%`)
    .join(', ')
  return language === 'hi'
    ? `${city.intersections.B.name} पर ${DIRECTIONS_HI[simulation.activeDirection]} सिग्नल ${simulation.signalPhase} है और ${simulation.remainingTime} सेकंड शेष हैं। घनत्व: ${densities}।`
    : `${city.intersections.B.name} has ${simulation.activeDirection} ${simulation.signalPhase} with ${simulation.remainingTime} seconds remaining. Approach density: ${densities}.`
}

function getSpeechVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return []
  return window.speechSynthesis.getVoices()
}

function selectVoice(voices, language) {
  const wanted = language === 'hi' ? ['hi-IN', 'hi'] : ['en-IN', 'en']
  return voices.find((voice) => wanted.includes(voice.lang)) ??
    voices.find((voice) => wanted.some((locale) => voice.lang.toLowerCase().startsWith(locale.toLowerCase()))) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith('en')) ??
    voices[0]
}

export default function VoiceAssistant() {
  const [open, setOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [draft, setDraft] = useState('')
  const [language, setLanguage] = useState('en')
  const [microphoneStatus, setMicrophoneStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [conversationMode, setConversationMode] = useState(false)
  const [roadVoiceEnabled, setRoadVoiceEnabled] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [lastSpoken, setLastSpoken] = useState('')
  const [voices, setVoices] = useState(getSpeechVoices)
  const [messageHistories, setMessageHistories] = useState({})
  const recognitionRef = useRef(null)
  const recognitionActiveRef = useRef(false)
  const listeningIntentRef = useRef(false)
  const restartTimerRef = useRef(null)
  const silenceTimerRef = useRef(null)
  const restartCountRef = useRef(0)
  const networkErrorCountRef = useRef(0)
  const fatalRecognitionRef = useRef(false)
  const finalTranscriptRef = useRef('')
  const isSpeakingRef = useRef(false)
  const isProcessingRef = useRef(false)
  const utteranceRef = useRef(null)
  const lastSpokenRef = useRef('')
  const openRef = useRef(open)
  const latestRef = useRef(null)
  const sendMessageRef = useRef(null)
  const announcedProximityRef = useRef(0)
  const announcedRoadRef = useRef(0)
  const { city } = useCity()
  const { state: simulation } = useTrafficSimulation()
  const contextKey = `${city.id}-${language}`
  const messages = messageHistories[contextKey] ?? [{ role: 'assistant', text: GREETINGS[language](city.name) }]

  useLayoutEffect(() => {
    openRef.current = open
    latestRef.current = { language }
    sendMessageRef.current = sendMessage
  })

  useEffect(() => {
    const synthesis = window.speechSynthesis
    if (!synthesis) return undefined
    const handleVoicesChanged = () => setVoices(synthesis.getVoices())
    synthesis.addEventListener?.('voiceschanged', handleVoicesChanged)
    return () => synthesis.removeEventListener?.('voiceschanged', handleVoicesChanged)
  }, [])

  function setStatus(status) {
    setMicrophoneStatus(status)
  }

  function setListeningIntent(value) {
    listeningIntentRef.current = value
    setListening(value)
  }

  function rememberSpeech(text) {
    lastSpokenRef.current = text
    setLastSpoken(text)
  }

  function clearRestartTimer() {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current)
      restartTimerRef.current = null
    }
  }

  function clearSilenceTimer() {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
  }

  function ensureRecognition() {
    if (recognitionRef.current) return recognitionRef.current
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Recognition) {
      fatalRecognitionRef.current = true
      setStatus('microphone-unavailable')
      setErrorMessage('Speech recognition is not supported by this browser. You can still type and send a message.')
      return null
    }

    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.onstart = () => {
      recognitionActiveRef.current = true
      if (!isSpeakingRef.current) setStatus('listening')
    }
    recognition.onresult = (event) => {
      if (!listeningIntentRef.current || isSpeakingRef.current || isProcessingRef.current) return
      let interimTranscript = ''
      let receivedFinal = false
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) {
          finalTranscriptRef.current += transcript
          receivedFinal = true
        } else {
          interimTranscript += transcript
        }
      }
      const transcript = `${finalTranscriptRef.current}${interimTranscript}`.trimStart()
      setDraft(transcript)
      restartCountRef.current = 0
      networkErrorCountRef.current = 0
      if (transcript) setErrorMessage('')
      if (receivedFinal) setStatus('processing')
      else setStatus('listening')
      if (finalTranscriptRef.current.trim()) {
        clearSilenceTimer()
        silenceTimerRef.current = window.setTimeout(() => {
          silenceTimerRef.current = null
          const completedTranscript = finalTranscriptRef.current.trim()
          if (!completedTranscript || isProcessingRef.current || !listeningIntentRef.current) return
          sendMessageRef.current?.(completedTranscript)
        }, 800)
      }
    }
    recognition.onerror = (event) => {
      const code = event.error
      if (code === 'aborted' && !listeningIntentRef.current) return
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setListeningIntent(false)
        fatalRecognitionRef.current = true
        setStatus('microphone-unavailable')
        setErrorMessage('Microphone permission was denied. Allow microphone access in your browser settings, then try again.')
      } else if (code === 'audio-capture') {
        setListeningIntent(false)
        fatalRecognitionRef.current = true
        setStatus('microphone-unavailable')
        setErrorMessage('No microphone was found. Connect or enable a microphone, then try again.')
      } else if (code === 'network') {
        networkErrorCountRef.current += 1
        setErrorMessage('Speech recognition has a network connection problem. Check your connection and try again.')
        if (networkErrorCountRef.current >= 2) {
          setListeningIntent(false)
          fatalRecognitionRef.current = true
          setStatus('microphone-unavailable')
        }
      } else if (code === 'no-speech' || code === 'nomatch') {
        setErrorMessage('No speech detected. Keep speaking or try the microphone again.')
      } else if (code !== 'aborted') {
        setErrorMessage(`Speech recognition failed (${code}). You can still type your question.`)
      }
    }
    recognition.onend = () => {
      recognitionActiveRef.current = false
      if (restartTimerRef.current !== null || silenceTimerRef.current !== null) return
      if (fatalRecognitionRef.current) return
      if (listeningIntentRef.current && openRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
        if (restartCountRef.current >= MAX_RESTARTS || networkErrorCountRef.current >= 2) {
          setListeningIntent(false)
          fatalRecognitionRef.current = networkErrorCountRef.current >= 2
          setStatus(networkErrorCountRef.current >= 2 ? 'microphone-unavailable' : 'idle')
          setErrorMessage(networkErrorCountRef.current >= 2
            ? 'Speech recognition stopped after repeated network failures. Check your connection before retrying.'
            : 'Speech recognition paused unexpectedly. Tap the microphone to start a new session.')
          return
        }
        restartCountRef.current += 1
        setStatus('requesting')
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null
          startExistingRecognition(true)
        }, 450)
      } else if (!isSpeakingRef.current && !isProcessingRef.current) {
        setStatus(listeningIntentRef.current ? 'processing' : 'idle')
      }
    }
    recognitionRef.current = recognition
    return recognition
  }

  function startExistingRecognition(isRestart = false) {
    if (!openRef.current || !listeningIntentRef.current || isSpeakingRef.current || isProcessingRef.current || recognitionActiveRef.current) return
    const recognition = recognitionRef.current
    if (!recognition) return
    recognition.lang = latestRef.current?.language === 'hi' ? 'hi-IN' : 'en-IN'
    setStatus('requesting')
    try {
      recognitionActiveRef.current = true
      recognition.start()
    } catch (error) {
      if (error?.name === 'InvalidStateError') {
        recognitionActiveRef.current = true
        return
      }
      recognitionActiveRef.current = false
      setListeningIntent(false)
      fatalRecognitionRef.current = true
      setStatus('microphone-unavailable')
      setErrorMessage(isRestart
        ? 'The microphone could not be restarted. Check browser permissions and try again.'
        : 'The microphone could not be started. Check browser permissions and try again.')
    }
  }

  function startRecognition() {
    if (!openRef.current || isSpeakingRef.current || isProcessingRef.current || recognitionActiveRef.current) return
    const recognition = ensureRecognition()
    if (!recognition) return
    clearRestartTimer()
    setListeningIntent(true)
    restartCountRef.current = 0
    networkErrorCountRef.current = 0
    fatalRecognitionRef.current = false
    clearSilenceTimer()
    finalTranscriptRef.current = ''
    setErrorMessage('')
    startExistingRecognition()
  }

  function stopRecognition({ abort = false, clearIntent = true } = {}) {
    clearRestartTimer()
    if (clearIntent) {
      clearSilenceTimer()
      setListeningIntent(false)
    }
    const recognition = recognitionRef.current
    if (recognition && recognitionActiveRef.current) {
      try {
        if (abort) recognition.abort()
        else recognition.stop()
      } catch {
        recognitionActiveRef.current = false
      }
    }
    if (clearIntent) setStatus('idle')
  }

  function finishSpeech(resume = false) {
    isSpeakingRef.current = false
    setIsSpeaking(false)
    utteranceRef.current = null
    if (resume && conversationMode && listeningIntentRef.current && openRef.current) {
      if (recognitionActiveRef.current) {
        stopRecognition({ clearIntent: false })
      }
      startExistingRecognition()
    } else if (!isProcessingRef.current) {
      setStatus(listeningIntentRef.current ? 'listening' : 'idle')
    }
  }

  function speakText(text, { resumeListening = false } = {}) {
    const synthesis = window.speechSynthesis
    if (!synthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      setErrorMessage('Spoken responses are not supported in this browser. Your answer is available as text.')
      if (resumeListening && conversationMode && listeningIntentRef.current) {
        setStatus('requesting')
        startExistingRecognition()
      } else {
        setStatus('idle')
      }
      return
    }
    if (muted) return

    const shouldResume = resumeListening && conversationMode && listeningIntentRef.current
    if (recognitionActiveRef.current) {
      stopRecognition({ abort: true, clearIntent: !shouldResume })
    } else if (listeningIntentRef.current && !shouldResume) {
      setListeningIntent(false)
    }

    synthesis.cancel()
    utteranceRef.current = null
    isSpeakingRef.current = true
    setIsSpeaking(true)
    setStatus('speaking')
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN'
    utterance.voice = selectVoice(voices, language) ?? null
    utterance.volume = volume
    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return
      finishSpeech(shouldResume)
    }
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return
      utteranceRef.current = null
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        setErrorMessage(`Speech output failed (${event.error}). The response is still available as text.`)
      }
      finishSpeech(shouldResume)
    }
    utteranceRef.current = utterance
    try {
      synthesis.speak(utterance)
    } catch {
      utteranceRef.current = null
      setErrorMessage('The browser could not start spoken output. The response is still available as text.')
      finishSpeech(shouldResume)
    }
  }

  function stopSpeaking({ resumeListening = false } = {}) {
    if (window.speechSynthesis) window.speechSynthesis.cancel()
    utteranceRef.current = null
    if (isSpeakingRef.current) finishSpeech(resumeListening)
  }

  function sendMessage(message = draft) {
    const question = message.trim()
    if (!question || isProcessingRef.current) return
    clearSilenceTimer()
    const shouldResume = conversationMode && listeningIntentRef.current
    setListeningIntent(shouldResume)
    isProcessingRef.current = true
    stopRecognition({ abort: true, clearIntent: false })
    finalTranscriptRef.current = ''
    setDraft('')
    setErrorMessage('')
    setStatus('processing')
    const fallbackAnswer = answerQuestion(question, language, city, simulation)
    voiceAssistantService.query({
      cityId: city.id,
      language,
      question,
      simulationState: simulation,
    }, fallbackAnswer).then((result) => {
      const answer = result?.answer || fallbackAnswer
      setMessageHistories((current) => ({
        ...current,
        [contextKey]: [
          ...(current[contextKey] ?? [{ role: 'assistant', text: GREETINGS[language](city.name) }]),
          { role: 'user', text: question },
          { role: 'assistant', text: answer },
        ],
      }))
      isProcessingRef.current = false
      if (!muted) {
        rememberSpeech(answer)
        speakText(answer, { resumeListening: shouldResume })
      } else if (shouldResume) {
        setStatus('requesting')
        startExistingRecognition()
      } else {
        setStatus('idle')
      }
    }).catch(() => {
      isProcessingRef.current = false
      setErrorMessage('The voice assistant service is unavailable. Showing the local simulation answer.')
      setMessageHistories((current) => ({
        ...current,
        [contextKey]: [
          ...(current[contextKey] ?? [{ role: 'assistant', text: GREETINGS[language](city.name) }]),
          { role: 'user', text: question },
          { role: 'assistant', text: fallbackAnswer },
        ],
      }))
      if (!muted) {
        rememberSpeech(fallbackAnswer)
        speakText(fallbackAnswer, { resumeListening: shouldResume })
      } else if (shouldResume) {
        setStatus('requesting')
        startExistingRecognition()
      } else {
        setStatus('idle')
      }
    })
  }

  function handleLanguageChange(nextLanguage) {
    setLanguage(nextLanguage)
    if (listeningIntentRef.current && recognitionActiveRef.current) {
      stopRecognition({ clearIntent: false })
    }
  }

  function closeAssistant() {
    openRef.current = false
    setListeningIntent(false)
    isProcessingRef.current = false
    stopRecognition({ abort: true })
    stopSpeaking()
    setErrorMessage('')
    setStatus('idle')
    setOpen(false)
  }

  function handleListenButton() {
    if (listeningIntentRef.current) {
      stopRecognition()
      setErrorMessage('')
      const completedTranscript = finalTranscriptRef.current.trim()
      if (completedTranscript) sendMessage(completedTranscript)
      return
    }
    if (isSpeakingRef.current) stopSpeaking()
    finalTranscriptRef.current = ''
    setDraft('')
    startRecognition()
  }

  function announceSignal() {
    const text = language === 'hi'
      ? `${city.voiceNameHindi ?? city.intersections.A.name} में ${DIRECTIONS_HI[simulation.activeDirection]} दिशा का सिग्नल लगभग ${simulation.remainingTime} सेकंड में हरा हो जाएगा।`
      : `The ${simulation.activeDirection} signal at ${city.intersections.A.name} is expected to turn green in ${simulation.remainingTime} seconds.`
    rememberSpeech(text)
    speakText(text, { resumeListening: conversationMode && listeningIntentRef.current })
  }

  function testSpeaker() {
    const text = language === 'hi' ? 'नमस्ते। यह स्मार्टफ्लो वॉइस टेस्ट है।' : 'Hello. This is the SmartFlow voice test.'
    rememberSpeech(text)
    speakText(text, { resumeListening: conversationMode && listeningIntentRef.current })
  }

  const announceProximity = useEffectEvent((announcement) => {
    if (muted) return
    const distance = proximityDistance(announcement.distanceKm, language)
    const text = announcement.type === 'clearance'
      ? language === 'hi'
        ? `${announcement.roadName} पर एम्बुलेंस आपके स्थान से आगे निकल गई है। सावधानी से आगे बढ़ें और ट्रैफिक सिग्नल का पालन करें।`
        : `The ambulance has passed your location on ${announcement.roadName}. Continue carefully and follow traffic signals.`
      : language === 'hi'
        ? `सावधान। ${announcement.roadName} पर ${DIRECTIONS_HI[announcement.direction]} दिशा से एक एम्बुलेंस लगभग ${distance} दूर आ रही है। कृपया सुरक्षित रूप से रास्ता दें।`
        : `Attention. An ambulance is approaching ${announcement.roadName} from the ${announcement.direction} direction, approximately ${distance} away. Please safely give way when possible.`
    rememberSpeech(text)
    speakText(text, { resumeListening: conversationMode && listeningIntentRef.current })
  })

  const announceRoadUpdate = useEffectEvent((announcement) => {
    if (muted) return
    const endpoints = `${city.intersections[announcement.from]?.name ?? announcement.from} और ${city.intersections[announcement.to]?.name ?? announcement.to}`
    const text = language === 'hi'
      ? announcement.type === 'reopen'
        ? `${announcement.roadName} फिर से खुल गई है। सावधानी से यात्रा करें।`
        : `सड़क सूचना। ${announcement.roadName}, ${endpoints} के बीच, सिमुलेशन में प्रभावित है। कृपया सुझाए गए वैकल्पिक मार्ग का उपयोग करें।`
      : announcement.type === 'reopen'
        ? `${announcement.roadName} has reopened in the simulation. Please continue carefully.`
        : `Road alert. ${announcement.roadName}, between ${city.intersections[announcement.from]?.name ?? announcement.from} and ${city.intersections[announcement.to]?.name ?? announcement.to}, is affected in the simulation. Please follow a recommended alternative route.`
    rememberSpeech(text)
    speakText(text, { resumeListening: conversationMode && listeningIntentRef.current })
  })

  useEffect(() => {
    const announcement = simulation.latestEmergencyAnnouncement
    if (!announcement || announcedProximityRef.current === announcement.id) return
    announcedProximityRef.current = announcement.id
    announceProximity(announcement)
  }, [simulation.latestEmergencyAnnouncement])

  useEffect(() => {
    const announcement = simulation.roadAnnouncement
    if (!roadVoiceEnabled || muted || !announcement || announcedRoadRef.current === announcement.id) return
    announcedRoadRef.current = announcement.id
    announceRoadUpdate(announcement)
  }, [simulation.roadAnnouncement, roadVoiceEnabled, muted])

  function toggleMute() {
    if (!muted) stopSpeaking({ resumeListening: conversationMode && listeningIntentRef.current })
    setMuted(!muted)
  }

  useEffect(() => () => {
    openRef.current = false
    listeningIntentRef.current = false
    clearRestartTimer()
    clearSilenceTimer()
    try {
      recognitionRef.current?.abort()
    } catch {
      recognitionRef.current = null
    }
    window.speechSynthesis?.cancel()
  }, [])

  const statusLabels = {
    idle: 'Idle',
    requesting: 'Requesting permission',
    listening: 'Listening',
    processing: 'Processing',
    speaking: 'Speaking',
    'microphone-unavailable': 'Microphone unavailable',
  }
  return (
    <>
      <button className={`voice-fab${open ? ' voice-active' : ''}`} onClick={() => open ? closeAssistant() : setOpen(true)} aria-label={open ? 'Close voice assistant' : 'Open voice assistant'}>
        {open ? <Icon name="close" size={21} /> : <Icon name="mic" size={21} />}
      </button>
      {open && <section className="assistant-panel" aria-label="SmartFlow voice assistant">
        <div className="assistant-header">
          <span className="assistant-mark"><span className="assistant-pulse" /><Icon name="mic" size={17} /></span>
          <div><strong>Flow assistant</strong><small>{city.name} · simulated data</small></div>
          <button onClick={closeAssistant} aria-label="Close assistant"><Icon name="close" size={17} /></button>
        </div>
        <div className="assistant-controls">
          <label>LANGUAGE
            <select aria-label="Voice assistant language" value={language} onChange={(event) => handleLanguageChange(event.target.value)}>
              <option value="en">English</option>
              <option value="hi">हिन्दी · Hindi</option>
            </select>
          </label>
          <button type="button" onClick={announceSignal}>Announce signal</button>
          <button type="button" onClick={testSpeaker}>Test speaker</button>
        </div>
        <div className="assistant-audio-controls">
          <button type="button" onClick={toggleMute} aria-pressed={muted}>{muted ? 'Enable voice' : 'Mute voice'}</button>
          <button type="button" onClick={() => lastSpoken && speakText(lastSpoken, { resumeListening: conversationMode && listeningIntentRef.current })} disabled={!lastSpoken}>Replay</button>
          <button type="button" onClick={() => stopSpeaking({ resumeListening: conversationMode && listeningIntentRef.current })} disabled={!isSpeaking}>Stop speaking</button>
          <label>Volume <input aria-label="Voice volume" type="range" min="0" max="1" step="0.1" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label>
        </div>
        <div className="assistant-live-brief">
          <span className="assistant-brief-label"><i /> SIMULATED CITY BRIEF</span>
          <strong>{city.scenarios.length} demo scenarios <span>·</span> {city.metrics.averageSpeed} km/h sample avg.</strong>
          <small>{city.name} · {city.intersections.B.name} · {simulation.activeDirection} {simulation.signalPhase} · {simulation.remainingTime}s</small>
        </div>
        <div className="assistant-conversation" role="log" aria-live="polite" aria-label="Assistant conversation">
          {messages.map((message, index) => <div className={`assistant-message${message.role === 'user' ? ' assistant-message-user' : ''}`} key={`${message.role}-${index}`}><span>{message.text}</span><small>{message.role === 'user' ? 'YOU' : 'SMARTFLOW AI'}</small></div>)}
        </div>
        <div className="assistant-announcement" lang={language === 'hi' ? 'hi-IN' : 'en-IN'}>
          {language === 'hi'
            ? `${city.voiceNameHindi ?? city.intersections.A.name} में ${DIRECTIONS_HI[simulation.activeDirection]} दिशा का सिग्नल लगभग ${simulation.remainingTime} सेकंड में हरा हो जाएगा।`
            : `The ${simulation.activeDirection} signal at ${city.intersections.A.name} is expected to turn green in ${simulation.remainingTime} seconds.`}
        </div>
        <form className="assistant-chat" onSubmit={(event) => { event.preventDefault(); sendMessage() }}>
          <input aria-label="Ask SmartFlow" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={language === 'hi' ? 'शहर के ट्रैफिक के बारे में पूछें…' : 'Ask about city traffic…'} />
          <button type="submit" aria-label="Send message" disabled={!draft.trim()}><Icon name="send" size={15} /></button>
        </form>
        <label className="assistant-conversation-mode">
          <input type="checkbox" checked={conversationMode} onChange={(event) => setConversationMode(event.target.checked)} />
          Conversation mode · listen again after replies
        </label>
        <label className="assistant-conversation-mode">
          <input type="checkbox" checked={roadVoiceEnabled} onChange={(event) => setRoadVoiceEnabled(event.target.checked)} />
          Announce simulated road closures and updates
        </label>
        <button className={`listen-button${listening ? ' is-listening' : ''}`} aria-pressed={listening} onClick={handleListenButton}>
          <Icon name="mic" size={17} />
          {listening ? 'Stop listening' : 'Start listening'}
          <span className="listen-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </button>
        <p className={`assistant-microphone-status status-${microphoneStatus}`} role="status" aria-live="polite">
          <span className={microphoneStatus === 'listening' ? 'status-waveform' : 'status-indicator'} aria-hidden="true">{microphoneStatus === 'listening' && <><i /><i /><i /><i /><i /></>}</span>
          Microphone: {statusLabels[microphoneStatus]}
        </p>
        {errorMessage && <p className="assistant-speech-status" role="alert">{errorMessage}</p>}
        <div className="assistant-suggestions">
          <button onClick={() => sendMessage(language === 'hi' ? 'कोई दुर्घटना या घटना है?' : 'Any accident reports?')}>{language === 'hi' ? 'दुर्घटना रिपोर्ट?' : 'Accident reports?'}</button>
          <button onClick={() => sendMessage(language === 'hi' ? 'सबसे अच्छा वैकल्पिक मार्ग कौन सा है?' : 'What are the alternative routes?')}>{language === 'hi' ? 'वैकल्पिक मार्ग?' : 'Alternative routes?'}</button>
        </div>
      </section>}
    </>
  )
}
