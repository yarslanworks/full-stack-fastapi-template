import { Circle, Marker, Polygon, Polyline, Rectangle } from 'react-leaflet'

import {
  type DrawnShape,
  formatCoordinates,
  getShapeGeometry,
} from './map-utils'

interface DrawnShapesProps {
  shapes: DrawnShape[]
  onUpdate: (
    id: number,
    geometry: DrawnShape['geometry'],
    coordinates: string,
  ) => void
  onRemove: (id: number) => void
}

export function DrawnShapes({ shapes, onUpdate, onRemove }: DrawnShapesProps) {
  return (
    <>
      {shapes.map((shape) => {
        const handleChange = (e: any) => {
          onUpdate(
            shape.id,
            getShapeGeometry(shape.type, e.target),
            formatCoordinates(shape.type, e.target),
          )
        }

        const handlers = {
          'pm:edit': handleChange,
          'pm:dragend': handleChange,
          'pm:remove': () => onRemove(shape.id),
        }

        if (shape.type === 'Marker' && shape.geometry.position) {
          return (
            <Marker
              key={shape.id}
              position={shape.geometry.position}
              eventHandlers={handlers}
            />
          )
        }
        if (
          shape.type === 'Circle' &&
          shape.geometry.center &&
          shape.geometry.radius !== undefined
        ) {
          return (
            <Circle
              key={shape.id}
              center={shape.geometry.center}
              radius={shape.geometry.radius}
              eventHandlers={handlers}
            />
          )
        }
        if (shape.type === 'Line' && shape.geometry.positions) {
          return (
            <Polyline
              key={shape.id}
              positions={shape.geometry.positions}
              eventHandlers={handlers}
            />
          )
        }
        if (shape.type === 'Polygon' && shape.geometry.positions) {
          return (
            <Polygon
              key={shape.id}
              positions={shape.geometry.positions}
              eventHandlers={handlers}
            />
          )
        }
        if (shape.type === 'Rectangle' && shape.geometry.bounds) {
          return (
            <Rectangle
              key={shape.id}
              bounds={shape.geometry.bounds}
              eventHandlers={handlers}
            />
          )
        }
        return null
      })}
    </>
  )
}
