const VEHICLE_TYPES = ['car', 'motorcycle', 'scooter', 'auto-rickshaw', 'e-rickshaw', 'bus']
const VEHICLES_PER_LANE = 10
const MIN_VEHICLE_GAP = 0.055

export function roadDirectionId(from, to) {
  return `${from}>${to}`
}

export function createRoadNetwork(city) {
  return city.roadSegments.map((segment) => ({
    ...segment,
    lanes: 2,
    capacity: 2 * VEHICLES_PER_LANE,
    closed: Boolean(segment.closed),
    closureReason: segment.closed ? 'Construction work' : '',
    closureMode: segment.closed ? 'indefinite' : '',
    closedDirections: [],
    blockedLanesByDirection: {},
    accident: Boolean(segment.accident),
    waterlogging: Boolean(segment.water),
    construction: Boolean(segment.closed),
    weather: Boolean(segment.weather),
  }))
}

export function directionCapacity(road, from, to) {
  const direction = roadDirectionId(from, to)
  if (road.closed || road.closedDirections?.includes(direction)) return 0
  const lanesPerDirection = Math.floor(road.lanes / 2)
  const blockedLanes = road.blockedLanesByDirection?.[direction] ?? 0
  return Math.max(0, lanesPerDirection - blockedLanes) * VEHICLES_PER_LANE
}

export function isRoadDirectionOpen(road, from, to) {
  return directionCapacity(road, from, to) > 0
}

function baseSpeedForDensity(density) {
  if (density <= 30) return 42
  if (density <= 60) return 30
  if (density <= 80) return 17
  return 7
}

export function deriveRoadNetwork(roads, vehicles = [], ambulanceJourney = null) {
  let ambulanceRoadId = null
  if (ambulanceJourney && !ambulanceJourney.completed) {
    let remainingKm = ambulanceJourney.progressKm
    for (const id of ambulanceJourney.routeEdges) {
      const routeRoad = roads.find((road) => road.id === id)
      if (!routeRoad) continue
      if (remainingKm <= routeRoad.distanceKm) {
        ambulanceRoadId = id
        break
      }
      remainingKm -= routeRoad.distanceKm
    }
  }
  return roads.map((road) => {
    const roadVehicles = vehicles.filter((vehicle) => vehicle.roadId === road.id)
    const currentVehicleCount = roadVehicles.length
    const averageWaitingSeconds = roadVehicles.length
      ? Number((roadVehicles.reduce((sum, vehicle) => sum + vehicle.waitSeconds, 0) / roadVehicles.length).toFixed(1))
      : 0
    const density = Math.min(100, Math.round((currentVehicleCount / Math.max(1, road.capacity)) * 100))
    const incidentDelay = (road.accident ? 5 : 0) + (road.waterlogging ? 8 : 0) +
      (road.construction ? 4 : 0) + (road.weather ? 3 : 0)
    const averageSpeedKph = road.closed
      ? currentVehicleCount ? Math.max(3, Math.round(baseSpeedForDensity(density) * 0.35)) : 0
      : Math.max(3, baseSpeedForDensity(density) - incidentDelay)
    const estimatedTravelTimeMinutes = averageSpeedKph
      ? Number(((road.distanceKm / averageSpeedKph) * 60 + incidentDelay).toFixed(1))
      : null
    const fromCount = roadVehicles.filter((vehicle) => vehicle.fromNode === road.from && vehicle.toNode === road.to).length
    const toCount = roadVehicles.filter((vehicle) => vehicle.fromNode === road.to && vehicle.toNode === road.from).length
    const activeIncidents = [
      road.accident && 'Accident',
      road.construction && 'Construction',
      road.waterlogging && 'Waterlogging',
      road.weather && 'Weather advisory',
    ].filter(Boolean)
    const directionCount = [road.from, road.to].filter((from) =>
      !isRoadDirectionOpen(road, from, from === road.from ? road.to : road.from),
    ).length
    const status = road.closed || directionCount === 2 ? 'Closed'
      : directionCount === 1 ? 'Partially closed'
      : road.accident ? 'Accident'
        : road.waterlogging ? 'Waterlogged'
          : road.construction ? 'Construction'
            : density >= 81 ? 'Severe congestion'
              : density >= 61 ? 'Heavy congestion'
                : density >= 31 ? 'Moderate traffic' : 'Open'
    const ambulanceOnRoad = ambulanceRoadId === road.id

    return {
      ...road,
      currentVehicleCount,
      density,
      averageSpeedKph,
      estimatedTravelTimeMinutes,
      averageWaitingSeconds,
      available: !road.closed && (
        isRoadDirectionOpen(road, road.from, road.to) ||
        isRoadDirectionOpen(road, road.to, road.from)
      ),
      status,
      activeIncidents,
      emergencyVehiclePresent: ambulanceOnRoad || roadVehicles.some((vehicle) => vehicle.type === 'ambulance'),
      directions: {
        [roadDirectionId(road.from, road.to)]: {
          from: road.from,
          to: road.to,
          vehicleCount: fromCount,
          capacity: directionCapacity(road, road.from, road.to),
          closed: !isRoadDirectionOpen(road, road.from, road.to),
        },
        [roadDirectionId(road.to, road.from)]: {
          from: road.to,
          to: road.from,
          vehicleCount: toCount,
          capacity: directionCapacity(road, road.to, road.from),
          closed: !isRoadDirectionOpen(road, road.to, road.from),
        },
      },
    }
  })
}

function roadCost(road, from, to, simulation) {
  if (!isRoadDirectionOpen(road, from, to)) return Number.POSITIVE_INFINITY
  const density = road.density ?? road.staticDensity ?? 0
  const speed = road.averageSpeedKph || baseSpeedForDensity(density)
  const travelMinutes = road.estimatedTravelTimeMinutes ??
    (road.distanceKm / Math.max(3, speed)) * 60
  const capacity = directionCapacity(road, from, to)
  const baseCapacity = Math.max(1, Math.floor(road.lanes / 2) * VEHICLES_PER_LANE)
  const lanePenalty = ((baseCapacity - capacity) / baseCapacity) * 12
  const incidentPenalty = (road.accident ? 8 : 0) + (road.waterlogging ? 12 : 0) +
    (road.construction ? 6 : 0) + (road.weather ? 5 : 0)
  let signalPenalty = 0
  if (to === 'B' && simulation?.signalPhase && simulation?.activeDirection) {
    const approach = from === 'A' ? 'West' : from === 'C' ? 'East' : from === 'E' ? 'South' : null
    if (approach && (simulation.signalPhase !== 'green' || simulation.activeDirection !== approach)) {
      signalPenalty = Math.min(20, Number(simulation.remainingTime ?? 0) * 0.5 + 3)
    }
  }
  return travelMinutes + density * 0.035 + lanePenalty + incidentPenalty + signalPenalty
}

function shortestPath(start, destination, roads, simulation, excludedRoadIds = new Set()) {
  if (start === destination) return { nodes: [start], edges: [], minutes: 0, distanceKm: 0 }
  const distances = new Map([[start, 0]])
  const previous = new Map()
  const pending = new Set([start])

  while (pending.size) {
    let current = null
    let currentDistance = Number.POSITIVE_INFINITY
    pending.forEach((node) => {
      const distance = distances.get(node) ?? Number.POSITIVE_INFINITY
      if (distance < currentDistance) {
        current = node
        currentDistance = distance
      }
    })
    if (current === null || currentDistance === Number.POSITIVE_INFINITY) break
    pending.delete(current)
    if (current === destination) break

    roads.forEach((road) => {
      if (excludedRoadIds.has(road.id)) return
      const next = road.from === current ? road.to : road.to === current ? road.from : null
      if (!next || !isRoadDirectionOpen(road, current, next)) return
      const cost = roadCost(road, current, next, simulation)
      const nextDistance = currentDistance + cost
      if (nextDistance < (distances.get(next) ?? Number.POSITIVE_INFINITY)) {
        distances.set(next, nextDistance)
        previous.set(next, { node: current, road })
        pending.add(next)
      }
    })
  }

  if (!previous.has(destination)) return null
  const nodes = [destination]
  const edges = []
  let current = destination
  while (current !== start) {
    const step = previous.get(current)
    if (!step) return null
    edges.unshift(step.road)
    current = step.node
    nodes.unshift(current)
  }
  return {
    nodes,
    edges,
    minutes: edges.reduce((sum, road, index) => sum + roadCost(road, nodes[index], nodes[index + 1], simulation), 0),
    distanceKm: edges.reduce((sum, road) => sum + road.distanceKm, 0),
  }
}

function simulationRoads(simulation, city) {
  return simulation?.roadNetwork?.length ? simulation.roadNetwork : city.roadSegments
}

export function findConnectedRoutes(start, destination, simulation, city, limit = 3) {
  if (start === destination) return []
  const roads = simulationRoads(simulation, city)
  const best = shortestPath(start, destination, roads, simulation)
  if (!best) return []
  const candidates = [best]
  best.edges.forEach((road) => {
    const alternative = shortestPath(start, destination, roads, simulation, new Set([road.id]))
    if (alternative && !candidates.some((candidate) => candidate.edges.map((edge) => edge.id).join(',') === alternative.edges.map((edge) => edge.id).join(','))) {
      candidates.push(alternative)
    }
  })
  return candidates.sort((left, right) => left.minutes - right.minutes).slice(0, limit)
}

export function findConnectedRoute(start, destination, simulation, city) {
  return findConnectedRoutes(start, destination, simulation, city, 1)[0] ?? null
}

export function createInitialRoadVehicles(city, roads, firstId = 1) {
  let id = firstId
  const vehicles = []
  const nodeIds = city.intersectionIds
  roads.forEach((road, roadIndex) => {
    const source = city.roadSegments.find((segment) => segment.id === road.id)
    const count = Math.round((source?.density ?? 30) * road.capacity / 100)
    const forwardCount = Math.ceil(count / 2)
    const reverseCount = Math.floor(count / 2)
    ;[[road.from, road.to, forwardCount], [road.to, road.from, reverseCount]].forEach(([from, to, directionCount], directionIndex) => {
      for (let index = 0; index < directionCount; index += 1) {
        const destination = nodeIds[(nodeIds.indexOf(to) + roadIndex + directionIndex + index + 1) % nodeIds.length]
        const tail = destination === to
          ? null
          : shortestPath(to, destination, roads, { roadNetwork: roads })
        const routeNodes = [from, to, ...(tail?.nodes.slice(1) ?? [])]
        const routeEdges = [road.id, ...(tail?.edges.map((edge) => edge.id) ?? [])]
        vehicles.push({
          id,
          type: VEHICLE_TYPES[(id - 1) % VEHICLE_TYPES.length],
          origin: from,
          destination,
          routeNodes,
          routeEdges,
          edgeIndex: 0,
          roadId: road.id,
          fromNode: from,
          toNode: to,
          progress: (index + 1) / (directionCount + 1),
          waitSeconds: 0,
          rerouteCount: 0,
        })
        id += 1
      }
    })
  })
  return { vehicles, nextId: id }
}

export function createRoadVehicle(id, from, destination, roads, city, forcedFirstRoadId = null) {
  const route = shortestPath(from, destination, roads, { roadNetwork: roads })
  if (!route?.edges.length) return null
  if (forcedFirstRoadId && route.edges[0].id !== forcedFirstRoadId) {
    const firstRoad = roads.find((road) => road.id === forcedFirstRoadId)
    if (!firstRoad || !isRoadDirectionOpen(firstRoad, from, firstRoad.from === from ? firstRoad.to : firstRoad.from)) return null
    const next = firstRoad.from === from ? firstRoad.to : firstRoad.from
    const tail = shortestPath(next, destination, roads, { roadNetwork: roads })
    const nodes = [from, next, ...(tail?.nodes.slice(1) ?? [])]
    const edges = [firstRoad, ...(tail?.edges ?? [])]
    return makeVehicle(id, from, destination, nodes, edges)
  }
  return makeVehicle(id, from, destination, route.nodes, route.edges)
}

function makeVehicle(id, origin, destination, routeNodes, routeEdges) {
  return {
    id,
    type: VEHICLE_TYPES[(id - 1) % VEHICLE_TYPES.length],
    origin,
    destination,
    routeNodes,
    routeEdges: routeEdges.map((road) => typeof road === 'string' ? road : road.id),
    edgeIndex: 0,
    roadId: null,
    fromNode: origin,
    toNode: routeNodes[1],
    progress: 0,
    waitSeconds: 0,
    rerouteCount: 0,
  }
}

function approachAtIntersection(node, fromNode) {
  if (node !== 'B') return null
  return fromNode === 'A' ? 'West' : fromNode === 'C' ? 'East' : fromNode === 'E' ? 'South' : null
}

function routeFromCurrentNode(vehicle, roads, city, simulation) {
  return shortestPath(vehicle.toNode, vehicle.destination, roads, simulation)
}

function rerouteVehicle(vehicle, roads, city, simulation) {
  const route = routeFromCurrentNode(vehicle, roads, city, simulation)
  if (!route) return { ...vehicle, waitingForRoute: true }
  const prefixNodes = vehicle.routeNodes.slice(0, vehicle.edgeIndex + 2)
  const prefixEdges = vehicle.routeEdges.slice(0, vehicle.edgeIndex + 1)
  const routeEdges = [...prefixEdges, ...route.edges.map((edge) => edge.id)]
  const routeNodes = [...prefixNodes, ...route.nodes.slice(1)]
  return {
    ...vehicle,
    routeEdges,
    routeNodes,
    rerouteCount: vehicle.rerouteCount + 1,
    waitingForRoute: false,
    diversionPending: true,
  }
}

function currentDirectionCount(vehicles, roadId, from, to) {
  return vehicles.filter((vehicle) => vehicle.roadId === roadId && vehicle.fromNode === from && vehicle.toNode === to).length
}

function hasEntrySpace(vehicles, roadId, from, to) {
  return vehicles.every((vehicle) =>
    vehicle.roadId !== roadId || vehicle.fromNode !== from || vehicle.toNode !== to || vehicle.progress >= MIN_VEHICLE_GAP,
  )
}

export function rerouteVehiclesForRoadClosure(vehicles, roadId, roads, city, simulation) {
  let divertedCount = 0
  const divertedRoutes = []
  const updatedVehicles = vehicles.map((vehicle) => {
    if (!vehicle.roadId || vehicle.roadId === roadId) return vehicle
    const nextRoads = vehicle.routeEdges.slice(vehicle.edgeIndex + 1)
    if (!nextRoads.includes(roadId)) return vehicle
    const rerouted = rerouteVehicle(vehicle, roads, city, simulation)
    if (rerouted.rerouteCount === vehicle.rerouteCount) return rerouted
    divertedCount += 1
    divertedRoutes.push(rerouted.routeNodes.join(' → '))
    return rerouted
  })
  return { vehicles: updatedVehicles, divertedCount, divertedRoutes }
}

export function advanceRoadTraffic(state, deltaSeconds, city) {
  const roads = state.roadNetwork
  let vehicles = state.roadVehicles.map((vehicle) => ({ ...vehicle }))
  let completedRoadTrips = state.completedRoadTrips
  let nextVehicleId = state.nextRoadVehicleId
  let divertedCount = 0
  let divertedRoutes = []
  const divertedEntryRoads = []
  const metrics = deriveRoadNetwork(roads, vehicles, state.ambulanceJourney)
  const reevaluateRoutes = Math.floor((state.roadClockSeconds + deltaSeconds) / 30) >
    Math.floor(state.roadClockSeconds / 30)

  const occupancy = new Map()
  vehicles.forEach((vehicle) => {
    if (vehicle.roadId) {
      const key = roadDirectionId(vehicle.fromNode, vehicle.toNode)
      occupancy.set(`${vehicle.roadId}:${key}`, (occupancy.get(`${vehicle.roadId}:${key}`) ?? 0) + 1)
    }
  })
  const ordered = [...vehicles].sort((left, right) => {
    if (left.roadId !== right.roadId) return String(left.roadId).localeCompare(String(right.roadId))
    if (left.fromNode !== right.fromNode) return left.fromNode.localeCompare(right.fromNode)
    if (left.toNode !== right.toNode) return left.toNode.localeCompare(right.toNode)
    return right.progress - left.progress
  })

  ordered.forEach((vehicle) => {
    const index = vehicles.findIndex((candidate) => candidate.id === vehicle.id)
    if (index < 0) return
    let current = vehicles[index]
    if (!current.roadId) {
      const route = shortestPath(current.fromNode, current.destination, metrics, state)
      if (!route?.edges.length) {
        vehicles[index] = { ...current, waitingForRoute: true, waitSeconds: current.waitSeconds + deltaSeconds }
        return
      }
      const firstRoad = route.edges[0]
      const nextNode = route.nodes[1]
      const direction = roadDirectionId(current.fromNode, nextNode)
      const used = occupancy.get(`${firstRoad.id}:${direction}`) ?? 0
      if (used >= directionCapacity(firstRoad, current.fromNode, nextNode) ||
        !hasEntrySpace(vehicles, firstRoad.id, current.fromNode, nextNode)) {
        vehicles[index] = { ...current, waitingForRoute: false, waitSeconds: current.waitSeconds + deltaSeconds }
        return
      }
      current = {
        ...current,
        routeNodes: route.nodes,
        routeEdges: route.edges.map((road) => road.id),
        edgeIndex: 0,
        roadId: firstRoad.id,
        fromNode: current.fromNode,
        toNode: nextNode,
        progress: 0,
        waitingForRoute: false,
        waitSeconds: 0,
      }
      occupancy.set(`${firstRoad.id}:${direction}`, used + 1)
      vehicles[index] = current
    }

    const road = metrics.find((item) => item.id === current.roadId)
    if (!road) return
    if (reevaluateRoutes && current.progress < 0.85) {
      const plannedEdges = current.routeEdges.slice(current.edgeIndex + 1)
      const plannedNodes = current.routeNodes.slice(current.edgeIndex + 1)
      const plannedCost = plannedEdges.reduce((sum, id, index) => {
        const edge = metrics.find((item) => item.id === id)
        return sum + (edge ? roadCost(edge, plannedNodes[index], plannedNodes[index + 1], state) : Number.POSITIVE_INFINITY)
      }, 0)
      const alternative = shortestPath(current.toNode, current.destination, metrics, state)
      const alternativeIds = alternative?.edges.map((edge) => edge.id) ?? []
      if (alternative && alternativeIds.join(',') !== plannedEdges.join(',') &&
        alternative.minutes < plannedCost * 0.85) {
        current = rerouteVehicle(current, metrics, city, state)
        if (current.rerouteCount > vehicles[index].rerouteCount) {
          divertedCount += 1
          divertedRoutes.push(current.routeNodes.join(' → '))
        }
        vehicles[index] = current
      }
    }
    const leader = vehicles
      .filter((candidate) => candidate.id !== current.id && candidate.roadId === current.roadId &&
        candidate.fromNode === current.fromNode && candidate.toNode === current.toNode &&
        candidate.progress > current.progress)
      .reduce((nearest, candidate) => Math.min(nearest, candidate.progress), 1)
    const density = road.density
    const stopAndGo = density >= 81 && Math.floor(state.roadClockSeconds + current.id) % 6 < 2
    const speedKph = stopAndGo ? 0 : road.averageSpeedKph
    const edgeDistance = road.distanceKm
    const progressDelta = edgeDistance > 0 ? (speedKph / 3600 * deltaSeconds) / edgeDistance : 0
    const proposed = Math.min(1, current.progress + progressDelta)
    const nextProgress = Math.min(proposed, Math.max(0, leader - MIN_VEHICLE_GAP))
    const reachedEnd = nextProgress >= 0.995
    const signalDirection = approachAtIntersection(current.toNode, current.fromNode)
    const signalAllowsEntry = !signalDirection ||
      (state.signalPhase === 'green' && state.activeDirection === signalDirection)

    if (!reachedEnd || !signalAllowsEntry) {
      vehicles[index] = {
        ...current,
        progress: signalAllowsEntry ? nextProgress : Math.min(nextProgress, 0.97),
        waitSeconds: signalAllowsEntry && nextProgress > current.progress ? 0 : current.waitSeconds + deltaSeconds,
      }
      return
    }

    if (current.edgeIndex >= current.routeEdges.length - 1) {
      const direction = roadDirectionId(current.fromNode, current.toNode)
      occupancy.set(`${current.roadId}:${direction}`, Math.max(0, (occupancy.get(`${current.roadId}:${direction}`) ?? 1) - 1))
      vehicles[index] = null
      completedRoadTrips += 1
      return
    }

    const nextRoadId = current.routeEdges[current.edgeIndex + 1]
    const nextNode = current.routeNodes[current.edgeIndex + 2]
    let nextRoad = metrics.find((item) => item.id === nextRoadId)
    if (!nextRoad || !isRoadDirectionOpen(nextRoad, current.toNode, nextNode)) {
      const rerouted = rerouteVehicle(current, metrics, city, state)
      if (rerouted.rerouteCount > current.rerouteCount) {
        divertedCount += 1
        divertedRoutes.push(rerouted.routeNodes.join(' → '))
      }
      current = rerouted
      vehicles[index] = current
      if (current.waitingForRoute) {
        vehicles[index] = { ...current, progress: 0.97, waitSeconds: current.waitSeconds + deltaSeconds }
        return
      }
      nextRoad = metrics.find((item) => item.id === current.routeEdges[current.edgeIndex + 1])
    }

    const followingNode = current.routeNodes[current.edgeIndex + 2]
    const direction = roadDirectionId(current.toNode, followingNode)
    const used = occupancy.get(`${nextRoad?.id}:${direction}`) ?? 0
    if (!nextRoad || used >= directionCapacity(nextRoad, current.toNode, followingNode) ||
      !hasEntrySpace(vehicles, nextRoad.id, current.toNode, followingNode)) {
      vehicles[index] = { ...current, progress: 0.97, waitSeconds: current.waitSeconds + deltaSeconds }
      return
    }

    const priorDirection = roadDirectionId(current.fromNode, current.toNode)
    occupancy.set(`${current.roadId}:${priorDirection}`, Math.max(0, (occupancy.get(`${current.roadId}:${priorDirection}`) ?? 1) - 1))
    occupancy.set(`${nextRoad.id}:${direction}`, used + 1)
    vehicles[index] = {
      ...current,
      roadId: nextRoad.id,
      fromNode: current.toNode,
      toNode: followingNode,
      edgeIndex: current.edgeIndex + 1,
      progress: 0,
      waitSeconds: 0,
      waitingForRoute: false,
      diversionPending: false,
    }
    if (current.diversionPending) divertedEntryRoads.push(nextRoad.id)
  })

  vehicles = vehicles.filter(Boolean)
  const roadClockSeconds = state.roadClockSeconds + deltaSeconds
  let roadSpawnRemainderSeconds = state.roadSpawnRemainderSeconds + deltaSeconds
  let roadSpawnCursor = state.roadSpawnCursor
  const spawnInterval = 12 / Math.max(1, state.roadDemandMultiplier ?? 1)
  if (roadSpawnRemainderSeconds >= spawnInterval && vehicles.length < 160) {
    roadSpawnRemainderSeconds -= spawnInterval
    const origin = city.intersectionIds[roadSpawnCursor % city.intersectionIds.length]
    const destination = city.intersectionIds[(roadSpawnCursor + 3) % city.intersectionIds.length]
    const route = shortestPath(origin, destination, deriveRoadNetwork(roads, vehicles), state)
    if (route?.edges.length) {
      const firstRoad = route.edges[0]
      const used = currentDirectionCount(vehicles, firstRoad.id, origin, route.nodes[1])
      if (used < directionCapacity(firstRoad, origin, route.nodes[1]) &&
        hasEntrySpace(vehicles, firstRoad.id, origin, route.nodes[1])) {
        vehicles.push({
          id: nextVehicleId,
          type: VEHICLE_TYPES[(nextVehicleId - 1) % VEHICLE_TYPES.length],
          origin,
          destination,
          routeNodes: route.nodes,
          routeEdges: route.edges.map((road) => road.id),
          edgeIndex: 0,
          roadId: firstRoad.id,
          fromNode: origin,
          toNode: route.nodes[1],
          progress: 0,
          waitSeconds: 0,
          rerouteCount: 0,
        })
        nextVehicleId += 1
      } else {
        vehicles.push({
          id: nextVehicleId,
          type: VEHICLE_TYPES[(nextVehicleId - 1) % VEHICLE_TYPES.length],
          origin,
          destination,
          routeNodes: route.nodes,
          routeEdges: route.edges.map((road) => road.id),
          edgeIndex: 0,
          roadId: null,
          fromNode: origin,
          toNode: route.nodes[1],
          progress: 0,
          waitSeconds: 0,
          rerouteCount: 0,
        })
        nextVehicleId += 1
      }
    }
    roadSpawnCursor += 1
  }

  return {
    roadVehicles: vehicles,
    roadNetwork: deriveRoadNetwork(roads, vehicles, state.ambulanceJourney),
    nextRoadVehicleId: nextVehicleId,
    completedRoadTrips,
    roadClockSeconds,
    roadSpawnRemainderSeconds,
    roadSpawnCursor,
    divertedCount,
    divertedRoutes,
    divertedEntryRoads,
  }
}

export function summarizeRoadNetwork(roads) {
  const capacity = roads.reduce((sum, road) => sum + road.capacity, 0)
  const vehicles = roads.reduce((sum, road) => sum + road.currentVehicleCount, 0)
  const weightedSpeed = roads.reduce((sum, road) => sum + road.averageSpeedKph * road.currentVehicleCount, 0)
  const congestedRoads = roads.filter((road) => road.density >= 61)
  const congestedNodes = new Set(congestedRoads.flatMap((road) => [road.from, road.to]))
  const openRoads = roads.filter((road) => road.available && road.estimatedTravelTimeMinutes !== null)
  const weightedTravel = openRoads.reduce((sum, road) => sum + road.estimatedTravelTimeMinutes, 0)
  return {
    density: capacity ? Math.round((vehicles / capacity) * 100) : 0,
    averageWaitingSeconds: Number((roads.reduce((sum, road) => sum + road.averageWaitingSeconds * road.currentVehicleCount, 0) / Math.max(1, vehicles)).toFixed(1)),
    averageSpeedKph: vehicles ? Number((weightedSpeed / vehicles).toFixed(1)) : 0,
    averageTravelMinutes: Number((weightedTravel / Math.max(1, openRoads.length)).toFixed(1)),
    vehicleCount: vehicles,
    congestedRoadCount: congestedRoads.length,
    affectedRoadCount: roads.filter((road) => road.closed || road.activeIncidents?.length).length,
    congestedIntersectionCount: congestedNodes.size,
  }
}
