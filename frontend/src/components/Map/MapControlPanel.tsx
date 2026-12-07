import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DEFAULT_TILE_URL, type DrawnShape } from './map-utils'

interface MapControlPanelProps {
  showClusters: boolean
  setShowClusters: (value: boolean) => void
  showHeatmap: boolean
  setShowHeatmap: (value: boolean) => void
  showDrawingTools: boolean
  setShowDrawingTools: (value: boolean) => void
  tileUrl: string
  tileUrlInput: string
  tileUrlError: string | null
  setTileUrlInput: (value: string) => void
  setTileUrlError: (value: string | null) => void
  onApplyTileUrl: () => void
  onResetTileUrl: () => void
  drawnShapes: DrawnShape[]
  onClearDrawnShapes: () => void
}

export function MapControlPanel({
  showClusters,
  setShowClusters,
  showHeatmap,
  setShowHeatmap,
  showDrawingTools,
  setShowDrawingTools,
  tileUrl,
  tileUrlInput,
  tileUrlError,
  setTileUrlInput,
  setTileUrlError,
  onApplyTileUrl,
  onResetTileUrl,
  drawnShapes,
  onClearDrawnShapes,
}: MapControlPanelProps) {
  const { t } = useTranslation()

  return (
    <div className="lg:col-span-1 flex flex-col gap-6 p-6 border rounded-xl bg-card text-card-foreground shadow-sm">
      <div>
        <h3 className="text-lg font-semibold tracking-tight">
          {t('map.controlsTitle')}
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          {t('map.controlsDesc')}
        </p>
      </div>

      {/* Layer Toggles */}
      <div className="flex flex-col gap-4">
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showClusters}
            onChange={(e) => setShowClusters(e.target.checked)}
            className="h-4 w-4 rounded-sm border-primary accent-primary text-primary-foreground focus:ring-primary"
          />
          <span className="text-sm font-medium">{t('map.clusters')}</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showHeatmap}
            onChange={(e) => setShowHeatmap(e.target.checked)}
            className="h-4 w-4 rounded-sm border-primary accent-primary text-primary-foreground focus:ring-primary"
          />
          <span className="text-sm font-medium">{t('map.heatmap')}</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showDrawingTools}
            onChange={(e) => setShowDrawingTools(e.target.checked)}
            className="h-4 w-4 rounded-sm border-primary accent-primary text-primary-foreground focus:ring-primary"
          />
          <span className="text-sm font-medium">{t('map.drawing')}</span>
        </label>
      </div>

      {/* Custom Tile URL Configuration */}
      <div className="flex flex-col gap-3 border-t pt-4">
        <Label
          htmlFor="tile-url-input"
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {t('map.tileUrlLabel')}
        </Label>
        <div className="flex flex-col gap-2">
          <Input
            id="tile-url-input"
            type="text"
            placeholder={t('map.tileUrlPlaceholder')}
            value={tileUrlInput}
            onChange={(e) => {
              setTileUrlInput(e.target.value)
              if (tileUrlError) {
                setTileUrlError(null)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onApplyTileUrl()
              }
            }}
            className={
              tileUrlError
                ? 'border-destructive focus-visible:ring-destructive/20 animate-shake'
                : ''
            }
          />
          {tileUrlError && (
            <span className="text-[11px] text-destructive font-medium animate-in fade-in slide-in-from-top-1 duration-200">
              {tileUrlError}
            </span>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={onApplyTileUrl}
              size="sm"
              className="flex-1"
            >
              {t('map.apply')}
            </Button>
            {tileUrl !== DEFAULT_TILE_URL && (
              <Button
                type="button"
                variant="outline"
                onClick={onResetTileUrl}
                size="sm"
              >
                {t('map.reset')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Drawn Shapes List */}
      <div className="flex-1 flex flex-col min-h-[150px]">
        <div className="flex justify-between items-center mb-2">
          <h4 className="text-sm font-semibold">{t('map.drawnGeometries')}</h4>
          {drawnShapes.length > 0 && (
            <button
              type="button"
              onClick={onClearDrawnShapes}
              className="text-[10px] text-destructive hover:underline"
            >
              {t('map.clearList')}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto max-h-[220px] border border-dashed rounded-lg p-2 bg-muted/40">
          {drawnShapes.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center text-xs text-muted-foreground p-4">
              {t('map.noShapes')}
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {drawnShapes.map((shape) => (
                <li
                  key={shape.id}
                  className="text-[11px] p-2 border rounded bg-card flex flex-col gap-1 border-muted shadow-2xs"
                >
                  <span className="font-semibold text-primary uppercase">
                    {shape.type}
                  </span>
                  <span className="font-mono text-muted-foreground truncate">
                    {shape.coordinates}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
