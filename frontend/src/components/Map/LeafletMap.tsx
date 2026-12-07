import L from 'leaflet'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'

// Leaflet CSS imports
import 'leaflet/dist/leaflet.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css'

// Geoman Drawing tool imports
import '@geoman-io/leaflet-geoman-free'
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css'

import markerIcon from 'leaflet/dist/images/marker-icon.png'
// Fix Leaflet's default marker icons in Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

import { DrawnShapes } from './DrawnShapes'
import { MapControlPanel } from './MapControlPanel'
import { GeomanControls, HeatmapLayer } from './MapLayers'
import {
  clusterMarkers,
  DEFAULT_TILE_URL,
  type DrawnShape,
  heatmapPoints,
  isValidTileUrl,
  MAP_CENTER,
} from './map-utils'

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

export default function LeafletMap() {
  const [showClusters, setShowClusters] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [showDrawingTools, setShowDrawingTools] = useState(true)
  const [drawnShapes, setDrawnShapes] = useState<DrawnShape[]>([])
  const { t } = useTranslation()
  const [tileUrl, setTileUrl] = useState(DEFAULT_TILE_URL)
  const [tileUrlInput, setTileUrlInput] = useState(DEFAULT_TILE_URL)
  const [tileUrlError, setTileUrlError] = useState<string | null>(null)

  const handleDrawCreate = (info: Omit<DrawnShape, 'id'>) => {
    setDrawnShapes((prev) => [...prev, { ...info, id: Date.now() }])
  }

  const clearDrawnShapes = () => {
    setDrawnShapes([])
  }

  const updateDrawnShape = (
    id: number,
    geometry: DrawnShape['geometry'],
    coordinates: string,
  ) => {
    setDrawnShapes((prev) =>
      prev.map((shape) =>
        shape.id === id ? { ...shape, geometry, coordinates } : shape,
      ),
    )
  }

  const removeDrawnShape = (id: number) => {
    setDrawnShapes((prev) => prev.filter((shape) => shape.id !== id))
  }

  const handleApplyTileUrl = () => {
    const trimmed = tileUrlInput.trim()
    if (!trimmed) {
      setTileUrlError(t('map.invalidTileUrl'))
      return
    }
    if (isValidTileUrl(trimmed)) {
      setTileUrl(trimmed)
      setTileUrlError(null)
    } else {
      setTileUrlError(t('map.invalidTileUrl'))
    }
  }

  const handleResetTileUrl = () => {
    setTileUrl(DEFAULT_TILE_URL)
    setTileUrlInput(DEFAULT_TILE_URL)
    setTileUrlError(null)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <MapControlPanel
        showClusters={showClusters}
        setShowClusters={setShowClusters}
        showHeatmap={showHeatmap}
        setShowHeatmap={setShowHeatmap}
        showDrawingTools={showDrawingTools}
        setShowDrawingTools={setShowDrawingTools}
        tileUrl={tileUrl}
        tileUrlInput={tileUrlInput}
        tileUrlError={tileUrlError}
        setTileUrlInput={setTileUrlInput}
        setTileUrlError={setTileUrlError}
        onApplyTileUrl={handleApplyTileUrl}
        onResetTileUrl={handleResetTileUrl}
        drawnShapes={drawnShapes}
        onClearDrawnShapes={clearDrawnShapes}
      />

      {/* Map Display */}
      <div className="lg:col-span-3 h-[550px] relative rounded-xl border overflow-hidden shadow-sm">
        <MapContainer
          center={MAP_CENTER}
          zoom={13}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            key={tileUrl}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={tileUrl}
          />

          {/* Marker Clustering */}
          {showClusters && (
            <MarkerClusterGroup>
              {clusterMarkers.map((marker, idx) => (
                <Marker key={idx} position={marker.position}>
                  <Popup>
                    <div className="p-1">
                      <h4 className="font-bold text-sm">
                        {t(marker.titleKey as any)}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t('map.coordinate')}: {marker.position[0]},{' '}
                        {marker.position[1]}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MarkerClusterGroup>
          )}

          {/* Heatmap Layer */}
          {showHeatmap && <HeatmapLayer points={heatmapPoints} />}

          {/* Geoman Drawing Controls */}
          <GeomanControls
            enabled={showDrawingTools}
            onDrawCreate={handleDrawCreate}
          />

          {/* Custom Drawn Shapes (Controlled Mode) */}
          <DrawnShapes
            shapes={drawnShapes}
            onUpdate={updateDrawnShape}
            onRemove={removeDrawnShape}
          />
        </MapContainer>
      </div>
    </div>
  )
}
