import L from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

import '@geoman-io/leaflet-geoman-free'
import 'leaflet.heat'

import {
  type DrawnShape,
  formatCoordinates,
  getShapeGeometry,
} from './map-utils'

interface GeomanControlsProps {
  enabled: boolean
  onDrawCreate: (info: Omit<DrawnShape, 'id'>) => void
}

export function GeomanControls({ enabled, onDrawCreate }: GeomanControlsProps) {
  const map = useMap()

  useEffect(() => {
    if (!map) return

    if (enabled) {
      // Add Geoman drawing and editing controls
      map.pm.addControls({
        position: 'topleft',
        drawMarker: true,
        drawCircleMarker: false,
        drawPolyline: true,
        drawRectangle: true,
        drawPolygon: true,
        drawCircle: true,
        editMode: true,
        dragMode: true,
        cutPolygon: false,
        removalMode: true,
      })

      // Event listener for shape creation
      const handleCreate = (e: any) => {
        const layer = e.layer
        const type = e.shape
        const coordinates = formatCoordinates(type, layer)
        const geometry = getShapeGeometry(type, layer)

        onDrawCreate({ type, coordinates, geometry })

        // Remove the layer created by Geoman so React-Leaflet renders it instead
        layer.remove()
      }

      map.on('pm:create', handleCreate)

      return () => {
        map.pm.removeControls()
        map.off('pm:create', handleCreate)
      }
    }
    map.pm.removeControls()
  }, [map, enabled, onDrawCreate])

  return null
}

interface HeatmapLayerProps {
  points: [number, number, number][]
}

export function HeatmapLayer({ points }: HeatmapLayerProps) {
  const map = useMap()

  useEffect(() => {
    if (!map) return

    // Create Leaflet Heatmap Layer
    const heatLayer = (L as any).heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 18,
      max: 1.0,
      gradient: {
        0.4: 'blue',
        0.6: 'cyan',
        0.7: 'lime',
        0.8: 'yellow',
        1.0: 'red',
      },
    })

    heatLayer.addTo(map)

    return () => {
      map.removeLayer(heatLayer)
    }
  }, [map, points])

  return null
}
