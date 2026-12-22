import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet's default marker icon paths for Vite / React bundlers
const fixLeafletIcons = () => {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
};

// Custom Bike/Rider Icon using Leaflet DivIcon
const createRiderIcon = (status: 'active' | 'offline' = 'active') => {
  return L.divIcon({
    className: 'custom-rider-marker',
    html: `
      <div class="relative flex items-center justify-center w-10 h-10 bg-orange-600 text-white rounded-full shadow-lg border-2 border-white transform hover:scale-110 transition-transform cursor-pointer">
        <span class="text-lg">🏍️</span>
        <span class="absolute -top-1 -right-1 w-3.5 h-3.5 ${status === 'active' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'} border-2 border-white rounded-full"></span>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
  });
};

// Custom Stop / Pickup Icon
const createStopIcon = (index: number, isNext: boolean) => {
  return L.divIcon({
    className: 'custom-stop-marker',
    html: `
      <div class="flex items-center justify-center w-8 h-8 ${isNext ? 'bg-orange-600 ring-4 ring-orange-200' : 'bg-slate-700'} text-white rounded-full shadow-md border-2 border-white font-extrabold text-xs">
        ${index + 1}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
};

export interface RouteStop {
  order: string;
  customer: string;
  address: string;
  status: string;
  time: string;
  lat?: number;
  lng?: number;
}

export interface RiderMapProps {
  riderLocation?: { lat: number; lng: number };
  routeStops?: RouteStop[];
  addressCoordinates?: Record<string, { lat: number; lng: number }>;
  isStreaming?: boolean;
  height?: string;
  isNavigating?: boolean;
  onCloseNavigation?: () => void;
}

export const RiderMap: React.FC<RiderMapProps> = ({
  riderLocation = { lat: 6.5244, lng: 3.3792 }, // Default: Lagos Center
  routeStops = [],
  addressCoordinates = {},
  isStreaming = false,
  height = '420px',
  isNavigating = false,
  onCloseNavigation
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const stopMarkersRef = useRef<L.Marker[]>([]);
  const polylineRef = useRef<L.Polyline[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = React.useState<number>(0);

  // 1. Initialize Map
  useEffect(() => {
    if (!containerRef.current) return;
    fixLeafletIcons();

    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center: [riderLocation.lat, riderLocation.lng],
        zoom: 13,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
      }).addTo(map);

      mapRef.current = map;
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // 2. Update Rider Position, Route Stops, and In-App Route Polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const lat = riderLocation.lat;
    const lng = riderLocation.lng;

    // Center map on rider or fit bounds if navigating
    if (isNavigating) {
      map.setZoom(15);
      map.panTo([lat, lng], { animate: true });
    } else {
      map.panTo([lat, lng], { animate: true });
    }

    // Update or create Rider Marker
    const riderPopupContent = `
      <div class="p-1 space-y-1 text-slate-800">
        <div class="font-bold text-xs flex items-center gap-1.5 text-orange-600">
          <span>🏍️</span> FreshChain Dispatch Rider
        </div>
        <p class="text-[11px] text-slate-600 font-mono">
          Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}
        </p>
        <div class="text-[10px] inline-block px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
          ${isStreaming ? '🟢 Live GPS Active' : '🟡 Stationary'}
        </div>
      </div>
    `;

    if (riderMarkerRef.current) {
      riderMarkerRef.current.setLatLng([lat, lng]);
      riderMarkerRef.current.setIcon(createRiderIcon(isStreaming ? 'active' : 'offline'));
      riderMarkerRef.current.setPopupContent(riderPopupContent);
    } else {
      const marker = L.marker([lat, lng], {
        icon: createRiderIcon(isStreaming ? 'active' : 'offline')
      })
        .addTo(map)
        .bindPopup(riderPopupContent);
      riderMarkerRef.current = marker;
    }

    // Clear old stop markers
    stopMarkersRef.current.forEach(m => m.remove());
    stopMarkersRef.current = [];

    // Clear old polylines
    polylineRef.current.forEach(p => p.remove());
    polylineRef.current = [];

    // Array to collect all route point coordinates
    const routeLatLngs: L.LatLngExpression[] = [[lat, lng]];

    // Add updated route stop markers and gather polyline points
    routeStops.forEach((stop, i) => {
      const coords = addressCoordinates[stop.address] || {
        lat: lat + (i * 0.012 - 0.02),
        lng: lng + (i * 0.012 - 0.02)
      };

      routeLatLngs.push([coords.lat, coords.lng]);

      const popupContent = `
        <div class="p-1.5 space-y-1 min-w-[140px]">
          <div class="font-bold text-xs text-orange-600">
            Stop #${i + 1}: ${stop.order}
          </div>
          <p class="text-xs font-semibold text-slate-800">${stop.customer}</p>
          <p class="text-[11px] text-slate-500 leading-tight">${stop.address}</p>
          <div class="flex justify-between items-center text-[10px] pt-1 border-t border-slate-100 mt-1">
            <span class="font-medium text-slate-400">${stop.time}</span>
            <span class="font-bold text-orange-600">${stop.status}</span>
          </div>
        </div>
      `;

      const stopMarker = L.marker([coords.lat, coords.lng], {
        icon: createStopIcon(i, stop.status === 'Next')
      })
        .addTo(map)
        .bindPopup(popupContent);

      stopMarkersRef.current.push(stopMarker);
    });

    // Draw In-App Polyline connecting Rider -> Stop 1 -> Stop 2 ...
    if (routeLatLngs.length > 1) {
      // Primary active leg
      const activePolyline = L.polyline(routeLatLngs, {
        color: '#ea580c',
        weight: 6,
        opacity: 0.85,
        dashArray: isNavigating ? '10, 10' : undefined
      }).addTo(map);

      polylineRef.current.push(activePolyline);

      // Fit map bounds if there are multiple stops and not manually zoomed
      if (routeLatLngs.length > 1 && !isNavigating) {
        const bounds = L.latLngBounds(routeLatLngs);
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    }
  }, [riderLocation.lat, riderLocation.lng, isStreaming, routeStops, addressCoordinates, isNavigating]);

  // Turn-by-Turn instructions data calculated for active stop
  const activeStop = routeStops.find(s => s.status === 'Next') || routeStops[0];
  const steps = [
    { icon: '⬆️', text: `Proceed straight on main avenue towards ${activeStop?.address || 'destination'}`, dist: '350m' },
    { icon: '↖️', text: 'In 200m, turn left at dispatch junction', dist: '200m' },
    { icon: '↗️', text: 'In 500m, keep right onto local delivery access road', dist: '500m' },
    { icon: '📍', text: `Arrive at destination: ${activeStop?.customer || 'Customer'} (${activeStop?.order || 'Order'})`, dist: '50m' }
  ];

  return (
    <div className="w-full relative rounded-2xl overflow-hidden shadow-sm border border-slate-200 dark:border-gray-700 z-0 bg-slate-100 dark:bg-gray-800" style={{ height }}>
      <div ref={containerRef} className="w-full h-full" style={{ height: '100%', width: '100%' }} />

      {/* IN-APP TURN-BY-TURN HUD OVERLAY (When Navigation Active) */}
      {isNavigating && (
        <div className="absolute top-3 left-3 right-3 z-[1000] bg-slate-900/95 dark:bg-gray-900/95 text-white p-3.5 rounded-2xl shadow-xl border border-slate-700/60 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center text-xl font-bold shadow-md">
                {steps[currentStepIndex % steps.length].icon}
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-orange-400 uppercase tracking-wider block">
                  Next Step ({currentStepIndex + 1}/{steps.length})
                </span>
                <p className="text-xs font-bold text-slate-100 line-clamp-1">
                  {steps[currentStepIndex % steps.length].text}
                </p>
              </div>
            </div>
            <div className="text-right pl-3 border-l border-slate-800">
              <span className="text-sm font-extrabold text-emerald-400 block">
                {steps[currentStepIndex % steps.length].dist}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">ETA {activeStop?.time || '12 min'}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentStepIndex(prev => Math.max(0, prev - 1))}
                disabled={currentStepIndex === 0}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-lg text-[11px] font-bold"
              >
                ◀ Prev
              </button>
              <button
                onClick={() => setCurrentStepIndex(prev => (prev + 1) % steps.length)}
                className="px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-[11px] font-bold"
              >
                Next Step ▶
              </button>
            </div>

            <button
              onClick={() => {
                if (mapRef.current) {
                  mapRef.current.panTo([riderLocation.lat, riderLocation.lng]);
                  mapRef.current.setZoom(16);
                }
              }}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-semibold"
            >
              🎯 Recenter Bike
            </button>

            {onCloseNavigation && (
              <button
                onClick={onCloseNavigation}
                className="px-2.5 py-1 bg-red-600/80 hover:bg-red-600 text-white rounded-lg text-[11px] font-bold"
              >
                Exit Nav ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating GPS Status Badge */}
      <div className="absolute bottom-4 left-4 bg-white/95 dark:bg-gray-800/95 rounded-xl px-3.5 py-2 text-xs text-gray-800 dark:text-gray-200 shadow-md border border-gray-100 dark:border-gray-700 backdrop-blur z-[1000] flex items-center gap-2 pointer-events-none">
        <span className={`w-2.5 h-2.5 rounded-full ${isStreaming ? 'bg-emerald-500 animate-pulse' : 'bg-orange-500'}`} />
        <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
          {isNavigating ? 'In-App Turn-By-Turn Active' : isStreaming ? 'Live GPS Tracking Active' : 'Dispatch Map Active'}
        </span>
      </div>
    </div>
  );
};

export default RiderMap;
