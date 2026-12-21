import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
// Assuming you saved the generated prompt output array in this folder path:
import locationDataset from '../data/nigeriaLocationData.json';
import nigeriaStates from '../app/utils/nigeria-states.json';

interface GeoNode {
  name: string;
  lat: number;
  lng: number;
}

interface StateNode {
  state: string;
  centerCoordinates: { lat: number; lng: number };
  lgas: GeoNode[];
  cities_and_hubs: GeoNode[];
}

export default function LocationSelector() {
  const navigate = useNavigate();
  // 1. Dropdown Form Values States
  const [selectedCountry, setSelectedCountry] = useState('Nigeria');
  const [selectedState, setSelectedState] = useState('');
  const [selectedLga, setSelectedLga] = useState('');
  const [selectedCityHub, setSelectedCityHub] = useState('');
  
  // UI Status tracking indicators
  const [isPinpointing, setIsPinpointing] = useState(false);
  const [geoError, setGeoError] = useState('');

  // Extract nested list subsets dynamically matching choices
  const countryData = locationDataset.find(c => c.country === selectedCountry);
  const activeStateObj = countryData?.states.find((s: any) => s.state === selectedState);

  // 2. Proximity Engine: Finds the closest item using the Haversine formulas
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth radius in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  // 3. The Core Auto-Pinpoint Trigger Handler
  const handleAutoPinpoint = () => {
    if (!navigator.geolocation) {
      setGeoError('Your browser device layer does not support GPS location tracking.');
      return;
    }

    setIsPinpointing(true);
    setGeoError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const statesList: StateNode[] = countryData?.states as unknown as StateNode[] || [];

        if (statesList.length === 0) return;

        // Find the absolute closest state by center coordinates
        let closestState = statesList[0];
        let minStateDist = Infinity;

        statesList.forEach((s) => {
          const dist = calculateDistance(latitude, longitude, s.centerCoordinates.lat, s.centerCoordinates.lng);
          if (dist < minStateDist) {
            minStateDist = dist;
            closestState = s;
          }
        });

        // Set state dropdown
        setSelectedState(closestState.state);

        // Find the absolute closest LGA within that specific state
        let closestLga = closestState.lgas[0];
        let minLgaDist = Infinity;
        closestState.lgas.forEach((l) => {
          const dist = calculateDistance(latitude, longitude, l.lat, l.lng);
          if (dist < minLgaDist) {
            minLgaDist = dist;
            closestLga = l;
          }
        });
        setSelectedLga(closestLga?.name || '');

        // Find the absolute closest Market Hub within that specific state
        let closestHub = closestState.cities_and_hubs[0];
        let minHubDist = Infinity;
        closestState.cities_and_hubs.forEach((h) => {
          const dist = calculateDistance(latitude, longitude, h.lat, h.lng);
          if (dist < minHubDist) {
            minHubDist = dist;
            closestHub = h;
          }
        });
        setSelectedCityHub(closestHub?.name || '');
        setIsPinpointing(false);
      },
      (error) => {
        setGeoError('GPS Permission Denied. Please select manually or check browser configuration.');
        setIsPinpointing(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-200">
      <div className="max-w-xl mx-auto mb-6">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 font-medium text-sm transition-colors cursor-pointer bg-transparent border-none outline-none"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>
      </div>

      <div className="w-full max-w-xl mx-auto p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700/60 transition-colors duration-200">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Coverage Location Setup</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Provide distribution coordinates or pinpoint live metrics.</p>
          </div>
          
          {/* Dynamic GPS Trigger Button */}
          <button
            type="button"
            onClick={handleAutoPinpoint}
            disabled={isPinpointing}
            className="flex items-center gap-2 px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 disabled:bg-gray-100 dark:disabled:bg-slate-700 disabled:text-gray-400 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            {isPinpointing ? 'Pinpointing Coordinates...' : 'Pinpoint My Location'}
          </button>
        </div>

        {geoError && (
          <div className="mb-4 p-2 text-xs bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-md border border-red-100 dark:border-red-900/30">
            ⚠️ {geoError}
          </div>
        )}

        <div className="space-y-4">
          {/* Country Picker Tier */}
          <div>
            <label className="text-xs font-bold text-gray-600 dark:text-gray-400 block mb-1">COUNTRY</label>
            <select
              value={selectedCountry}
              onChange={(e) => {
                setSelectedCountry(e.target.value);
                setSelectedState('');
                setSelectedLga('');
                setSelectedCityHub('');
              }}
              className="w-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-700 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900 dark:text-white"
            >
              {locationDataset.map(c => (
                <option key={c.country} value={c.country}>{c.country}</option>
              ))}
            </select>
          </div>

          {/* State Cascader Tier */}
          <div>
            <label className="text-xs font-bold text-gray-600 dark:text-gray-400 block mb-1">STATE / REGION</label>
            <select
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedLga('');
                setSelectedCityHub('');
              }}
              className="w-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-700 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900 dark:text-white"
            >
              <option value="">-- Select State --</option>
              {countryData?.states.map((s: any) => (
                <option key={s.state} value={s.state}>{s.state}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* LGA Menu Picker Tier */}
            <div>
              <label className="text-xs font-bold text-gray-600 dark:text-gray-400 block mb-1">LOCAL GOVERNMENT (LGA)</label>
              <select
                value={selectedLga}
                disabled={!selectedState}
                onChange={(e) => setSelectedLga(e.target.value)}
                className="w-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-700 disabled:opacity-50 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900 dark:text-white"
              >
                <option value="">-- Select LGA --</option>
                {nigeriaStates.find(s => s.state === selectedState)?.cities.map((city: string) => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>

            {/* City / Agricultural Hub Picker Tier */}
            <div>
              <label className="text-xs font-bold text-gray-600 dark:text-gray-400 block mb-1">CITY / MARKET HUB</label>
              <select
                value={selectedCityHub}
                disabled={!selectedState}
                onChange={(e) => setSelectedCityHub(e.target.value)}
                className="w-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-700 disabled:opacity-50 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900 dark:text-white"
              >
                <option value="">-- Select Hub / Town --</option>
                {activeStateObj?.cities_and_hubs.map((h: any) => (
                  <option key={h.name} value={h.name}>{h.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
