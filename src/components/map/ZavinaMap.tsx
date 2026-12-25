'use client'

import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const POSITION: [number, number] = [-6.3445, -37.7385]
const PIN = L.divIcon({
  className: '',
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#400000;border:7px solid #E0A35C;box-shadow:0 4px 18px rgb(42 0 0/.4)"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

export default function ZavinaMap() {
  return (
    <MapContainer center={POSITION} zoom={16} scrollWheelZoom={false} dragging={!L.Browser.mobile} style={{ width: '100%', height: '100%' }}>
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
        maxZoom={19}
      />
      <Marker position={POSITION} icon={PIN} alt="Zavina" />
    </MapContainer>
  )
}
