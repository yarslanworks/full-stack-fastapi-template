// --- Mock Data ---
// San Francisco Coordinates
export const MAP_CENTER: [number, number] = [37.7749, -122.4194]

export const DEFAULT_TILE_URL =
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

// Mock points for Marker Clustering (Store Locations / Assets)
export const clusterMarkers = [
  {
    position: [37.7749, -122.4194] as [number, number],
    titleKey: 'map.sfCenter',
  },
  {
    position: [37.7833, -122.4167] as [number, number],
    titleKey: 'map.unionSquare',
  },
  {
    position: [37.7699, -122.4468] as [number, number],
    titleKey: 'map.haightAshbury',
  },
  {
    position: [37.808, -122.4177] as [number, number],
    titleKey: 'map.fisherman',
  },
  {
    position: [37.7608, -122.435] as [number, number],
    titleKey: 'map.castro',
  },
  {
    position: [37.7599, -122.4148] as [number, number],
    titleKey: 'map.mission',
  },
  {
    position: [37.7891, -122.4014] as [number, number],
    titleKey: 'map.financial',
  },
  {
    position: [37.7785, -122.3892] as [number, number],
    titleKey: 'map.oracle',
  },
  {
    position: [37.7649, -122.3994] as [number, number],
    titleKey: 'map.missionBay',
  },
  {
    position: [37.7954, -122.3937] as [number, number],
    titleKey: 'map.ferryBuilding',
  },
]

// Mock points for Heatmap (lat, lng, intensity)
export const heatmapPoints: [number, number, number][] = [
  [37.7749, -122.4194, 0.9],
  [37.7752, -122.42, 0.8],
  [37.774, -122.418, 0.6],
  [37.7833, -122.4167, 0.75],
  [37.784, -122.418, 0.85],
  [37.782, -122.415, 0.5],
  [37.7699, -122.4468, 0.95],
  [37.7705, -122.445, 0.7],
  [37.768, -122.448, 0.65],
  [37.7599, -122.4148, 0.8],
  [37.761, -122.416, 0.85],
  [37.758, -122.413, 0.9],
  [37.7891, -122.4014, 0.75],
  [37.79, -122.403, 0.7],
]

export interface DrawnShape {
  id: number
  type: string
  coordinates: string
  geometry: {
    position?: [number, number]
    center?: [number, number]
    radius?: number
    positions?: [number, number][] | [number, number][][]
    bounds?: [[number, number], [number, number]]
  }
}

export const formatCoordinates = (type: string, layer: any): string => {
  if (type === 'Marker') {
    const latlng = layer.getLatLng()
    return `Lat: ${latlng.lat.toFixed(5)}, Lng: ${latlng.lng.toFixed(5)}`
  }
  if (type === 'Circle') {
    const latlng = layer.getLatLng()
    const radius = layer.getRadius()
    return `Center: [${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}], Radius: ${radius.toFixed(1)}m`
  }

  // Polygons, Rectangles, Polylines
  const latlngs = layer.getLatLngs()
  const formatted = Array.isArray(latlngs[0])
    ? (latlngs[0] as any[])
        .map((p: any) => `[${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}]`)
        .join(', ')
    : (latlngs as any[])
        .map((p: any) => `[${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}]`)
        .join(', ')
  return `Coords: [${formatted}]`
}

export const getShapeGeometry = (type: string, layer: any) => {
  if (type === 'Marker') {
    const latlng = layer.getLatLng()
    return { position: [latlng.lat, latlng.lng] as [number, number] }
  }
  if (type === 'Circle') {
    const latlng = layer.getLatLng()
    const radius = layer.getRadius()
    return {
      center: [latlng.lat, latlng.lng] as [number, number],
      radius: radius,
    }
  }
  if (type === 'Rectangle') {
    const bounds = layer.getBounds()
    const northEast = bounds.getNorthEast()
    const southWest = bounds.getSouthWest()
    return {
      bounds: [
        [southWest.lat, southWest.lng],
        [northEast.lat, northEast.lng],
      ] as [[number, number], [number, number]],
    }
  }
  if (type === 'Polygon') {
    const latlngs = layer.getLatLngs()
    const coords = Array.isArray(latlngs[0])
      ? (latlngs[0] as any[]).map((p) => [p.lat, p.lng] as [number, number])
      : (latlngs as any[]).map((p) => [p.lat, p.lng] as [number, number])
    return { positions: coords }
  }
  if (type === 'Line') {
    const latlngs = layer.getLatLngs()
    const coords = (latlngs as any[]).map(
      (p) => [p.lat, p.lng] as [number, number],
    )
    return { positions: coords }
  }
  return {}
}

export const isValidTileUrl = (url: string): boolean => {
  if (!url) return false
  // Replace standard Leaflet placeholders {s}, {z}, {x}, {y}, {-y}, {r}
  // with a dummy valid alphanumeric character to pass standard URL parsing.
  const normalized = url.replace(/\{[a-zA-Z0-9-]+\}/g, '1')
  try {
    const parsed = new URL(normalized)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch (_) {
    return false
  }
}
