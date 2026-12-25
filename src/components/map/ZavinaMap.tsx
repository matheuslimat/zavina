'use client'

import { MapContainer, Polygon, TileLayer, Tooltip } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/** Limite do bairro Alto Branco, em Campina Grande (OpenStreetMap). */
const ALTO_BRANCO: [number, number][] = [
  [-7.2042, -35.8881], [-7.2075, -35.887], [-7.2086, -35.8871], [-7.2085, -35.8866], [-7.2081, -35.8868],
  [-7.208, -35.8859], [-7.2105, -35.8762], [-7.2045, -35.8746], [-7.2012, -35.8768], [-7.199, -35.8771],
  [-7.1982, -35.8779], [-7.1985, -35.8786], [-7.198, -35.8794], [-7.1978, -35.8837], [-7.2002, -35.8876], [-7.2021, -35.8867],
]

export default function ZavinaMap() {
  return (
    <MapContainer bounds={ALTO_BRANCO} boundsOptions={{ padding: [28, 28] }} scrollWheelZoom={false} dragging={!L.Browser.mobile} style={{ width: '100%', height: '100%' }}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      <Polygon positions={ALTO_BRANCO} pathOptions={{ color: '#400000', weight: 2.5, dashArray: '2 7', lineCap: 'round', fillColor: '#E0A35C', fillOpacity: 0.28 }}>
        <Tooltip permanent direction="center" className="bairro">Alto Branco</Tooltip>
      </Polygon>
    </MapContainer>
  )
}
