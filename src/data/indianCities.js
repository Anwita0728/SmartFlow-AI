const NODE_POSITIONS = {
  A: { x: 160, y: 170 },
  B: { x: 500, y: 170 },
  C: { x: 840, y: 170 },
  D: { x: 160, y: 440 },
  E: { x: 500, y: 440 },
  F: { x: 840, y: 440 },
}

const CITY_SEEDS = {
  lucknow: {
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    voiceNameHindi: 'हज़रतगंज',
    temperatureC: 18,
    weather: 'Winter fog',
    weatherAdvisory: 'Simulated fog advisory · visibility reduced',
    densities: { North: 68, East: 42, South: 84, West: 30 },
    vehicleCounts: [28, 20, 46, 19, 61, 22],
    nodeDensities: [32, 56, 76, 44, 82, 28],
    roadDensities: [24, 82, 46, 56, 51, 91, 27],
    metrics: { averageSpeed: 24, roads: 186, trips: '48.2k', signalHealth: 94, signalsOnline: 126, signalsReview: 6, signalsOffline: 2, communityReports: '2,481', weeklyReports: 186 },
    intersections: ['Hazratganj', 'Polytechnic Chauraha', 'Gomti Nagar', 'Charbagh', 'Alambagh', 'Indira Nagar'],
    roads: {
      AB: 'Faizabad Road', BC: 'Gomti Nagar Link', AD: 'Mahatma Gandhi Marg',
      BE: 'Shaheed Path Link', CF: 'Ring Road', DE: 'Kanpur Road', EF: 'LDA Road',
    },
    hospital: 'King George’s Medical University',
    park: 'Janeshwar Mishra Park',
    districts: ['OLD LUCKNOW', 'GOMTI NAGAR', 'CHARBAGH ZONE', 'INDIRA NAGAR'],
    routeOptions: [
      { id: 'green', name: 'Lower-density corridor', edges: ['AB', 'BE'], time: 14, distance: '5.8 km', status: 'Lower simulated traffic' },
      { id: 'balanced', name: 'Central connector', edges: ['AB', 'BC'], time: 19, distance: '7.2 km', status: 'Moderate simulated traffic' },
      { id: 'alternate', name: 'South link', edges: ['AD', 'DE', 'EF'], time: 24, distance: '9.4 km', status: 'Construction scenario on route' },
    ],
  },
  delhi: {
    name: 'Delhi',
    state: 'Delhi',
    voiceNameHindi: 'कनॉट प्लेस',
    temperatureC: 12,
    weather: 'Dense winter fog',
    weatherAdvisory: 'Simulated fog advisory · low visibility',
    densities: { North: 82, East: 64, South: 72, West: 49 },
    vehicleCounts: [58, 35, 72, 41, 44, 64],
    nodeDensities: [55, 68, 78, 47, 63, 52],
    roadDensities: [70, 86, 60, 59, 73, 89, 54],
    metrics: { averageSpeed: 21, roads: 312, trips: '92.6k', signalHealth: 91, signalsOnline: 248, signalsReview: 18, signalsOffline: 5, communityReports: '5,204', weeklyReports: 312 },
    intersections: ['Connaught Place', 'Kashmere Gate', 'Karol Bagh', 'India Gate', 'Lajpat Nagar', 'Dwarka Sector 10'],
    roads: {
      AB: 'Ring Road', BC: 'Vikas Marg', AD: 'Janpath', BE: 'Barakhamba Road',
      CF: 'Outer Ring Road', DE: 'Mathura Road', EF: 'Dwarka Road',
    },
    hospital: 'AIIMS New Delhi',
    park: 'Lodhi Garden',
    districts: ['CENTRAL DELHI', 'NORTH DELHI', 'NEW DELHI', 'SOUTH-WEST DELHI'],
    routeOptions: [
      { id: 'green', name: 'Inner Ring corridor', edges: ['AB', 'BE'], time: 18, distance: '7.6 km', status: 'Lower simulated traffic' },
      { id: 'balanced', name: 'East connector', edges: ['AB', 'BC'], time: 23, distance: '9.1 km', status: 'Moderate simulated traffic' },
      { id: 'alternate', name: 'South approach', edges: ['AD', 'DE', 'EF'], time: 31, distance: '12.8 km', status: 'Fog scenario on route' },
    ],
  },
  mumbai: {
    name: 'Mumbai',
    state: 'Maharashtra',
    voiceNameHindi: 'दादर',
    temperatureC: 29,
    weather: 'Humid, partly cloudy',
    weatherAdvisory: 'Simulated coastal rain watch',
    densities: { North: 75, East: 88, South: 61, West: 54 },
    vehicleCounts: [65, 48, 71, 35, 88, 52],
    nodeDensities: [62, 73, 85, 55, 92, 64],
    roadDensities: [78, 91, 63, 86, 84, 94, 67],
    metrics: { averageSpeed: 19, roads: 274, trips: '76.4k', signalHealth: 92, signalsOnline: 216, signalsReview: 14, signalsOffline: 5, communityReports: '4,913', weeklyReports: 274 },
    intersections: ['Dadar T.T.', 'Bandra Junction', 'Andheri East', 'CSMT Junction', 'BKC Connector', 'Powai Junction'],
    roads: {
      AB: 'Western Express Link', BC: 'Andheri–Kurla Road', AD: 'S.V. Road',
      BE: 'BKC Connector', CF: 'Powai Link Road', DE: 'Eastern Express Link', EF: 'LBS Marg',
    },
    hospital: 'KEM Hospital',
    park: 'Sanjay Gandhi National Park',
    districts: ['DADAR', 'WESTERN SUBURBS', 'SOUTH MUMBAI', 'EASTERN SUBURBS'],
    routeOptions: [
      { id: 'green', name: 'BKC connector', edges: ['AB', 'BE'], time: 17, distance: '6.9 km', status: 'Lower simulated traffic' },
      { id: 'balanced', name: 'Western link', edges: ['AB', 'BC'], time: 24, distance: '10.2 km', status: 'Office-hour scenario' },
      { id: 'alternate', name: 'Harbour approach', edges: ['AD', 'DE', 'EF'], time: 29, distance: '12.5 km', status: 'Monsoon scenario on route' },
    ],
  },
  bengaluru: {
    name: 'Bengaluru',
    state: 'Karnataka',
    voiceNameHindi: 'मेजेस्टिक',
    temperatureC: 23,
    weather: 'Partly cloudy',
    weatherAdvisory: 'Simulated evening shower watch',
    densities: { North: 58, East: 91, South: 86, West: 47 },
    vehicleCounts: [42, 38, 62, 33, 81, 49],
    nodeDensities: [48, 62, 91, 42, 86, 68],
    roadDensities: [57, 91, 46, 78, 73, 88, 66],
    metrics: { averageSpeed: 22, roads: 231, trips: '61.8k', signalHealth: 93, signalsOnline: 188, signalsReview: 11, signalsOffline: 3, communityReports: '3,876', weeklyReports: 231 },
    intersections: ['Majestic', 'Hebbal Flyover', 'Whitefield Main Road', 'KR Market', 'Silk Board Junction', 'Indiranagar 100 Feet Road'],
    roads: {
      AB: 'Bellary Road', BC: 'Old Airport Road', AD: 'Mysore Road',
      BE: 'Outer Ring Road', CF: 'Whitefield Main Road', DE: 'Hosur Road', EF: '100 Feet Road',
    },
    hospital: 'Victoria Hospital',
    park: 'Cubbon Park',
    districts: ['CENTRAL BENGALURU', 'NORTH BENGALURU', 'SOUTH BENGALURU', 'EAST BENGALURU'],
    routeOptions: [
      { id: 'green', name: 'Inner connector', edges: ['AB', 'BE'], time: 16, distance: '6.2 km', status: 'Lower simulated traffic' },
      { id: 'balanced', name: 'Hebbal approach', edges: ['AB', 'BC'], time: 27, distance: '10.8 km', status: 'Office-hour scenario' },
      { id: 'alternate', name: 'South corridor', edges: ['AD', 'DE', 'EF'], time: 33, distance: '13.6 km', status: 'Construction scenario on route' },
    ],
  },
  hyderabad: {
    name: 'Hyderabad',
    state: 'Telangana',
    voiceNameHindi: 'आबिड्स',
    temperatureC: 28,
    weather: 'Warm, dry',
    weatherAdvisory: 'Simulated heat and evening shower watch',
    densities: { North: 63, East: 73, South: 55, West: 88 },
    vehicleCounts: [38, 60, 52, 34, 66, 58],
    nodeDensities: [41, 73, 69, 38, 81, 62],
    roadDensities: [51, 76, 58, 72, 62, 85, 49],
    metrics: { averageSpeed: 26, roads: 205, trips: '54.1k', signalHealth: 95, signalsOnline: 171, signalsReview: 8, signalsOffline: 2, communityReports: '3,142', weeklyReports: 205 },
    intersections: ['Abids Junction', 'Secunderabad Clock Tower', 'HITEC City', 'Nampally', 'Mehdipatnam', 'Kukatpally Junction'],
    roads: {
      AB: 'S.P. Road', BC: 'HITEC City Link', AD: 'Nampally Road',
      BE: 'Outer Ring Link', CF: 'Kukatpally Road', DE: 'Mehdipatnam Road', EF: 'JNTU Road',
    },
    hospital: 'Osmania General Hospital',
    park: 'K.B.R. National Park',
    districts: ['ABIDS', 'SECUNDERABAD', 'OLD CITY', 'CYBERABAD'],
    routeOptions: [
      { id: 'green', name: 'Outer Ring connector', edges: ['AB', 'BE'], time: 15, distance: '6.1 km', status: 'Lower simulated traffic' },
      { id: 'balanced', name: 'HITEC corridor', edges: ['AB', 'BC'], time: 21, distance: '8.7 km', status: 'Moderate simulated traffic' },
      { id: 'alternate', name: 'South link', edges: ['AD', 'DE', 'EF'], time: 27, distance: '11.3 km', status: 'Construction scenario on route' },
    ],
  },
}

const NODE_IDS = Object.keys(NODE_POSITIONS)
const EDGE_DISTANCES_KM = { AB: 2.4, BC: 3.1, AD: 2.8, BE: 3.2, CF: 2.6, DE: 2.4, EF: 3 }
const EDGE_LAYOUT = {
  AB: { x: 276, y: 151 }, BC: { x: 616, y: 151 },
  DE: { x: 273, y: 421 }, EF: { x: 616, y: 421 },
  AD: { x: 146, y: 343, rotate: -90 }, BE: { x: 486, y: 343, rotate: -90 }, CF: { x: 826, y: 343, rotate: -90 },
}
function createCity(seed, id) {
  const [a, b, c, d, e, f] = seed.intersections
  const [countA, countB, countC, countD, countE, countF] = seed.vehicleCounts
  const [densityA, densityB, densityC, densityD, densityE, densityF] = seed.nodeDensities
  const intersections = {
    A: { ...NODE_POSITIONS.A, name: a, roads: `${seed.roads.AB} · ${seed.roads.AD}`, vehicles: countA, density: densityA, signal: 'green', countdown: 18, green: 14 },
    B: { ...NODE_POSITIONS.B, name: b, roads: `${seed.roads.AB} · ${seed.roads.BE}`, vehicles: countB, density: densityB, signal: 'green', countdown: 22, green: 18 },
    C: { ...NODE_POSITIONS.C, name: c, roads: `${seed.roads.BC} · ${seed.roads.CF}`, vehicles: countC, density: densityC, signal: 'red', countdown: 12, green: 23 },
    D: { ...NODE_POSITIONS.D, name: d, roads: `${seed.roads.AD} · ${seed.roads.DE}`, vehicles: countD, density: densityD, signal: 'green', countdown: 9, green: 17 },
    E: { ...NODE_POSITIONS.E, name: e, roads: `${seed.roads.BE} · ${seed.roads.DE}`, vehicles: countE, density: densityE, signal: 'red', countdown: 21, green: 24 },
    F: { ...NODE_POSITIONS.F, name: f, roads: `${seed.roads.CF} · ${seed.roads.EF}`, vehicles: countF, density: densityF, signal: 'green', countdown: 14, green: 13 },
  }
  const [ab, bc, ad, be, cf, de, ef] = seed.roadDensities
  const roadSegments = [
    { id: 'AB', from: 'A', to: 'B', density: ab, minutes: 4, distanceKm: EDGE_DISTANCES_KM.AB, name: seed.roads.AB },
    { id: 'BC', from: 'B', to: 'C', density: bc, minutes: 5, distanceKm: EDGE_DISTANCES_KM.BC, name: seed.roads.BC, accident: true },
    { id: 'AD', from: 'A', to: 'D', density: ad, minutes: 5, distanceKm: EDGE_DISTANCES_KM.AD, name: seed.roads.AD, water: true },
    { id: 'BE', from: 'B', to: 'E', density: be, minutes: 5, distanceKm: EDGE_DISTANCES_KM.BE, name: seed.roads.BE, dynamic: true },
    { id: 'CF', from: 'C', to: 'F', density: cf, minutes: 4, distanceKm: EDGE_DISTANCES_KM.CF, name: seed.roads.CF, weather: true },
    { id: 'DE', from: 'D', to: 'E', density: de, minutes: 6, distanceKm: EDGE_DISTANCES_KM.DE, name: seed.roads.DE, closed: true },
    { id: 'EF', from: 'E', to: 'F', density: ef, minutes: 4, distanceKm: EDGE_DISTANCES_KM.EF, name: seed.roads.EF },
  ]

  intersections.C.incident = 'Simulated collision response drill'
  intersections.C.weather = seed.weatherAdvisory
  intersections.D.incident = 'Simulated waterlogging scenario'
  intersections.D.weather = 'Simulated standing-water risk'
  intersections.E.incident = 'Simulated road-closure scenario'
  intersections.E.weather = seed.weather
  intersections.B.incident = 'No active simulated incident'
  intersections.B.weather = seed.weather
  intersections.A.incident = 'No active simulated incident'
  intersections.A.weather = seed.weather
  intersections.F.incident = 'No active simulated incident'
  intersections.F.weather = seed.weatherAdvisory

  const scenarios = [
    { id: `${id}-office`, title: 'Office-hour congestion', location: `${a} · ${seed.roads.AB}`, detail: 'Peak-period queue buildup on the simulated approach.', time: '08:45 IST', severity: 'Medium', icon: 'wind', type: 'warning' },
    { id: `${id}-festival`, title: 'Festival traffic', location: `${b} · ${seed.roads.BE}`, detail: 'Crowd-related traffic surge scenario near a local gathering.', time: 'Scenario 02', severity: 'High', icon: 'users', type: 'urgent' },
    { id: `${id}-monsoon`, title: 'Monsoon waterlogging', location: `${d} · ${seed.roads.AD}`, detail: 'Simulated water accumulation after heavy monsoon rain.', time: 'Scenario 03', severity: 'High', icon: 'alert', type: 'urgent' },
    { id: `${id}-fog`, title: 'Winter fog advisory', location: `${f} · ${seed.roads.CF}`, detail: 'Reduced-visibility driving scenario; use caution.', time: '06:20 IST', severity: 'Medium', icon: 'wind', type: 'warning' },
    { id: `${id}-construction`, title: 'Road construction', location: `${e} · ${seed.roads.DE}`, detail: 'Simulated lane closure for construction and diversion planning.', time: 'Scenario 05', severity: 'High', icon: 'alert', type: 'urgent' },
    { id: `${id}-pothole`, title: 'Pothole report', location: `${c} · ${seed.roads.BC}`, detail: 'Sample citizen report awaiting verification in the demo.', time: 'Scenario 06', severity: 'Medium', icon: 'alert', type: 'warning' },
    { id: `${id}-signal`, title: 'Traffic signal failure', location: `${c} · ${seed.roads.CF}`, detail: 'Signal outage response and manual traffic-control drill.', time: 'Scenario 07', severity: 'Critical', icon: 'signal', type: 'urgent' },
    { id: `${id}-ambulance`, title: 'Emergency vehicle movement', location: `${b} · ${seed.roads.BE}`, detail: 'Ambulance priority scenario uses safe yellow and all-red clearance.', time: 'Scenario 08', severity: 'Critical', icon: 'alert', type: 'urgent' },
  ]

  const incidents = [
    { id: `${id}-incident-1`, title: 'Simulated collision response drill', location: `${c} · ${seed.roads.BC}`, severity: 'Critical', time: 'Scenario 01', icon: 'alert', state: 'Responding' },
    { id: `${id}-incident-2`, title: 'Office-hour congestion scenario', location: `${a} · ${seed.roads.AB}`, severity: 'Warning', time: 'Scenario 02', icon: 'wind', state: 'Monitoring' },
    { id: `${id}-incident-3`, title: 'Signal failure drill', location: `${c} · ${seed.roads.CF}`, severity: 'Warning', time: 'Scenario 03', icon: 'signal', state: 'Dispatched' },
  ]
  const hazards = [
    { id: 'accident', type: 'accident', x: 900, y: 170, target: 'C', label: `Simulated collision scenario near ${c}` },
    { id: 'water', type: 'water', x: 101, y: 440, target: 'D', label: `Simulated waterlogging scenario near ${d}` },
    { id: 'closure', type: 'closure', x: 330, y: 440, target: 'E', label: `Simulated road closure on ${seed.roads.DE} between ${d} and ${e}` },
    { id: 'weather', type: 'weather', x: 900, y: 440, target: 'F', label: `Simulated weather advisory near ${f}` },
  ]

  const citizenReports = [
    { id: `${id}-report-1`, name: 'Priya Verma', action: 'reported', title: 'Pothole (demo)', location: `${e} · ${seed.roads.DE}`, time: '4m', initials: 'PV', avatar: 'avatar-coral', verified: true, type: 'Road obstruction', status: 'Verified' },
    { id: `${id}-report-2`, name: 'Aarav Sharma', action: 'shared', title: 'Clear road update (demo)', location: `${a} · ${seed.roads.AB}`, time: '12m', initials: 'AS', avatar: 'avatar-blue', verified: true, type: 'Clear road update', status: 'Verified' },
    { id: `${id}-report-3`, name: 'Kavya Singh', action: 'reported', title: 'Waterlogging (demo)', location: `${d} · ${seed.roads.AD}`, time: '19m', initials: 'KS', avatar: 'avatar-violet', verified: false, type: 'Flooding', status: 'In review' },
  ]

  return {
    ...seed,
    id,
    intersections,
    intersectionIds: NODE_IDS,
    roadSegments: roadSegments.map((edge) => ({ ...edge, ...EDGE_LAYOUT[edge.id] })),
    hazards,
    districts: seed.districts,
    hospital: seed.hospital,
    park: seed.park,
    dataLabel: 'SIMULATED DEMONSTRATION DATA · NOT LIVE',
    mapDisclosure: 'Simplified road network simulation · not an exact geographic map',
    weather: { temperatureC: seed.temperatureC, condition: seed.weather, advisory: seed.weatherAdvisory },
    metrics: seed.metrics,
    scenarios,
    incidents,
    citizenReports,
    mapEvents: scenarios.slice(0, 3).map(({ title, location, time, type, icon }) => ({ title, location, time, type: type === 'urgent' ? 'urgent' : 'warning', icon })),
    responseUnits: [
      ['Medical unit 04', `${seed.hospital} ambulance bay`, '3 min'],
      ['Traffic unit 12', `${a} traffic post`, '5 min'],
      ['Rescue unit 02', `${d} response point`, '7 min'],
    ],
    contributors: [
      { name: `${seed.name} Mobility Team`, role: 'City operations team', points: 4280, reports: 184, initials: seed.name.slice(0, 2).toUpperCase(), style: 'rank-gold' },
      { name: 'Aarav Sharma', role: 'City administrator', points: 3910, reports: 156, initials: 'AS', style: 'rank-silver' },
      { name: 'Priya Verma', role: 'Community team', points: 3675, reports: 142, initials: 'PV', style: 'rank-bronze' },
      { name: 'Kabir Khan', role: 'Community contributor', points: 3240, reports: 128, initials: 'KK', style: '' },
      { name: 'Ananya Rao', role: 'Community contributor', points: 2980, reports: 113, initials: 'AR', style: '' },
    ],
    routes: seed.routeOptions.map((route) => ({ ...route, via: route.edges.map((edgeId) => seed.roads[edgeId]).join(' → ') })),
    corridors: ['AB', 'BC', 'AD', 'CF'].map((edgeId, index) => ({ name: seed.roads[edgeId], value: [84, 68, 51, 37][index] })),
  }
}

export const INDIAN_CITIES = Object.fromEntries(
  Object.entries(CITY_SEEDS).map(([id, seed]) => [id, createCity(seed, id)]),
)
export const CITY_OPTIONS = Object.values(INDIAN_CITIES)
export const DEFAULT_CITY_ID = 'lucknow'
export const INDIAN_ADMIN = { name: 'Aarav Sharma', initials: 'AS', role: 'City administrator' }

export function formatIndianDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

export function formatIndianTime(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

export function formatIndianNumber(value) {
  return new Intl.NumberFormat('en-IN').format(value)
}
