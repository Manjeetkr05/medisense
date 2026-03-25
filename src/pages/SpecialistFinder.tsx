import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Icon } from 'leaflet';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { MapPin, Phone, Search, Navigation, Info } from 'lucide-react';
import { Input } from '../components/ui/input';
import { useStore } from '../store/useStore';

const userIcon = new Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const hospitalIcon = new Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface Facility {
  id: number;
  name: string;
  type: string;
  lat: number;
  lon: number;
  address: string;
  phone: string | null;
  distance: number;
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 13);
  }, [center, map]);
  return null;
}

export default function SpecialistFinder() {
  const [userLocation, setUserLocation] = useState<[number, number]>([28.6139, 77.2090]); // Default to New Delhi
  const [locationGranted, setLocationGranted] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { visits, doctor, activePatientId } = useStore();
  
  // Get recommendation from latest visit
  const recommendation = visits[0]?.recommendedSpecialist;

  const fetchFacilities = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const query = `[out:json][timeout:25];
(
  node["amenity"="hospital"](around:10000,${lat},${lon});
  node["amenity"="clinic"](around:10000,${lat},${lon});
  node["amenity"="doctors"](around:10000,${lat},${lon});
  way["amenity"="hospital"](around:10000,${lat},${lon});
  way["amenity"="clinic"](around:10000,${lat},${lon});
);
out body center;`;

      const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: query
      });

      if (!response.ok) throw new Error("API request failed");

      const data = await response.json();
      
      const parsedFacilities: Facility[] = data.elements.map((element: any) => {
        const facilityLat = element.lat || element.center?.lat;
        const facilityLon = element.lon || element.center?.lon;
        
        return {
          id: element.id,
          name: element.tags?.name || "Unnamed Facility",
          type: element.tags?.amenity || "clinic",
          lat: facilityLat,
          lon: facilityLon,
          address: element.tags?.["addr:full"] || element.tags?.["addr:street"] || "Address not listed",
          phone: element.tags?.phone || element.tags?.["contact:phone"] || null,
          distance: haversine(lat, lon, facilityLat, facilityLon)
        };
      });

      const sorted = parsedFacilities.sort((a, b) => a.distance - b.distance).slice(0, 10);
      setFacilities(sorted);
      
      if (sorted.length === 0) {
        setError("No facilities found within 10km. Try searching in a nearby larger city.");
      }
    } catch (err) {
      console.error(err);
      setError("Unable to load map data. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          setUserLocation([lat, lon]);
          setLocationGranted(true);
          fetchFacilities(lat, lon);
        },
        (error) => {
          console.error("Error getting location: ", error);
          setLocationGranted(false);
        }
      );
    }
  }, [fetchFacilities]);

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citySearch.trim()) return;
    
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(citySearch)}&format=json`, {
        headers: { 'User-Agent': 'MediSensePro/1.0' }
      });
      const data = await resp.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        setUserLocation([lat, lon]);
        setLocationGranted(true);
        fetchFacilities(lat, lon);
      } else {
        setError("City not found. Please try another search term.");
        setLoading(false);
      }
    } catch (err) {
      setError("Failed to geocode city. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Nearby Specialist Finder</h1>
          <p className="text-slate-500">Locate healthcare professionals in your vicinity</p>
        </div>
      </div>

      {recommendation && (
        <div className="bg-teal-50 border border-teal-100 p-4 rounded-xl flex items-center justify-between gap-4 animate-in slide-in-from-top duration-500">
           <div className="flex items-center gap-3">
             <div className="bg-teal-100 p-2 rounded-lg text-teal-700">
               <Info size={20} />
             </div>
             <div>
               <p className="text-sm font-bold text-teal-900">AI Recommendation Found</p>
               <p className="text-xs text-teal-700">The latest clinical analysis suggests consulting a <strong>{recommendation}</strong>.</p>
             </div>
           </div>
           <Button 
             size="sm" 
             className="bg-teal-600 hover:bg-teal-700 text-white border-none shrink-0"
             onClick={() => {
               setCitySearch(recommendation);
               // Trigger search logic if needed, or just set the input
             }}
           >
             Search for {recommendation}
           </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4 flex flex-col h-[600px]">
          {!locationGranted && !loading && facilities.length === 0 && (
            <form onSubmit={handleCitySearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input 
                placeholder="Enter your city or area" 
                className="pl-10"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
              />
              <p className="text-xs text-slate-500 mt-2">Location access denied or failed. Please search manually.</p>
            </form>
          )}

          <div className="space-y-4 flex-1 overflow-y-auto pr-2">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full space-y-4 text-slate-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-700"></div>
                <p>Finding nearby healthcare facilities...</p>
              </div>
            ) : error ? (
              <div className="text-center p-8 bg-red-50 text-red-600 rounded-lg border border-red-200">
                <p>{error}</p>
              </div>
            ) : facilities.length > 0 ? (
              facilities.map((doc) => (
                <Card key={doc.id} className="hover:shadow-md transition-shadow hover:border-teal-200">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-slate-800">{doc.name}</h3>
                        <span className={`inline-block px-2 py-1 mt-1 rounded text-xs font-bold ${doc.type === 'hospital' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                          {doc.type.charAt(0).toUpperCase() + doc.type.slice(1)}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-600">
                        {doc.distance.toFixed(1)} km
                      </div>
                    </div>
                    
                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                      <div className="flex flex-start gap-2">
                        <MapPin size={16} className="text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{doc.address}</span>
                      </div>
                      {doc.phone && (
                        <div className="flex items-center gap-2">
                          <Phone size={16} className="text-slate-400 shrink-0" />
                          <span>{doc.phone}</span>
                        </div>
                      )}
                    </div>
                    
                    <Button 
                      variant="outline" 
                      className="w-full mt-4 border-teal-200 text-teal-700 hover:bg-teal-50"
                      onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${doc.lat},${doc.lon}`, '_blank', 'noopener,noreferrer')}
                    >
                      <Navigation size={16} className="mr-2" />
                      Get Directions
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-2 h-[600px] rounded-xl overflow-hidden border border-slate-200 shadow-sm relative z-0">
          <MapContainer 
            center={userLocation} 
            zoom={13} 
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            
            <MapUpdater center={userLocation} />
            
            {(locationGranted || facilities.length > 0) && (
              <Marker position={userLocation} icon={userIcon}>
                <Popup>
                  <div className="font-bold text-slate-800">Your location</div>
                </Popup>
              </Marker>
            )}

            {facilities.map((doc) => (
              <Marker key={doc.id} position={[doc.lat, doc.lon]} icon={hospitalIcon}>
                <Popup>
                  <div className="p-1 max-w-[200px]">
                    <div className="font-bold text-slate-800">{doc.name}</div>
                    <div className="text-teal-600 text-sm font-medium capitalize mb-1">{doc.type}</div>
                    <div className="text-xs text-slate-700 mb-2">{doc.distance.toFixed(1)} km away</div>
                    
                    <div className="text-xs text-slate-600 space-y-1 mb-3">
                      <div className="flex items-start gap-1">
                        <MapPin size={12} className="shrink-0 mt-0.5" />
                        <span>{doc.address}</span>
                      </div>
                      {doc.phone && (
                        <div className="flex items-center gap-1">
                          <Phone size={12} className="shrink-0" />
                          <span>{doc.phone}</span>
                        </div>
                      )}
                    </div>
                    
                    <a 
                      href={`https://www.google.com/maps/dir/?api=1&destination=${doc.lat},${doc.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-center w-full bg-teal-600 text-white hover:bg-teal-700 rounded py-1.5 text-xs font-medium transition-colors"
                    >
                      Get Directions
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
