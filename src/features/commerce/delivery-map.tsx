"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { restaurantButton, restaurantControl } from "./restaurant-cart-ui";

export type DeliveryPoint = { latitude: number; longitude: number; accuracy?: number };
const copyright = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function DeliveryMap({ center, onConfirm, viewOnly = false }: { center: [number, number]; onConfirm?: (point?: DeliveryPoint) => void; viewOnly?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const instance = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const change = useRef(onConfirm);
  const [point, setPoint] = useState<DeliveryPoint>();
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const locationRequest = useRef(0);
  const active = useRef(false);

  useEffect(() => { change.current = onConfirm; }, [onConfirm]);
  const [latitude, longitude] = center;
  useEffect(() => {
    active.current = true;
    let disposed = false;
    const element = container.current;
    const select = (lat: number, lng: number) => {
      locationRequest.current += 1;
      setLocating(false);
      setPoint({ latitude: lat, longitude: lng });
      setConfirmed(false);
      change.current?.(undefined);
    };
    void import("leaflet").then((L) => {
      if (disposed || !element) return;
      const map = L.map(element, { scrollWheelZoom: false }).setView([latitude, longitude], latitude === 0 && longitude === 0 ? 2 : 14);
      instance.current = map;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: copyright, maxZoom: 19, referrerPolicy: "origin",
      }).addTo(map);
      const pin = L.divIcon({
        className: "",
        html: '<span style="display:block;width:24px;height:24px;border:3px solid white;border-radius:50% 50% 50% 0;background:#b91c1c;transform:rotate(-45deg);box-shadow:0 1px 5px #333"></span>',
        iconSize: [24, 24], iconAnchor: [12, 24],
      });
      marker.current = L.marker([latitude, longitude], { icon: pin, draggable: !viewOnly, title: "Delivery pin" });
      if (viewOnly) { marker.current.addTo(map); return; }
      setMapReady(true);
      marker.current.on("dragend", () => {
        const coordinate = marker.current?.getLatLng().wrap();
        if (coordinate) select(coordinate.lat, coordinate.lng);
      });
      map.on("click", (event) => {
        const coordinate = event.latlng.wrap();
        select(coordinate.lat, coordinate.lng);
      });
    }).catch(() => { if (!disposed) setMessage("The map is unavailable. Try reloading this page."); });
    return () => {
      disposed = true;
      active.current = false;
      locationRequest.current += 1;
      instance.current?.remove();
      instance.current = null;
      marker.current = null;
    };
  }, [latitude, longitude, viewOnly]);

  useEffect(() => {
    if (point && mapReady && instance.current && marker.current) marker.current.setLatLng([point.latitude, point.longitude]).addTo(instance.current);
  }, [point, mapReady]);

  function locate() {
    if (!navigator.geolocation) {
      setMessage("GPS is unavailable. Please select your delivery position on the map.");
      return;
    }

    const request = ++locationRequest.current;
    setLocating(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (!active.current || request !== locationRequest.current) return;
      setLocating(false);
      const detected = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
      };

      setPoint(detected);
      setMessage("Location detected. Please check the pin and confirm.");
      setConfirmed(false);
      change.current?.(undefined);
      instance.current?.setView([coords.latitude, coords.longitude], 17);
    }, () => {
      if (!active.current || request !== locationRequest.current) return;
      setLocating(false);
      setMessage("Could not detect your location. Allow location permission or select your position on the map.");
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  }

  if (viewOnly) return <div ref={container} className="relative isolate h-64 min-w-0 overflow-hidden rounded-lg" aria-label="Confirmed delivery location" tabIndex={0} />;

  return <div className="space-y-2">
    <p className="text-sm">Select a point or drag the pin. The map provider receives tile requests for the area you view.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      <button className={`${restaurantButton} min-h-12 w-full`} type="button" disabled={locating} onClick={locate}>{locating ? "Finding location…" : "Use my current location"}</button>
      <button className={restaurantControl} type="button" disabled={!mapReady} onClick={() => instance.current?.setView(point ? [point.latitude, point.longitude] : center, 15)}>Recenter map</button>
    </div>
    <div className="relative isolate h-56 w-full min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-slate-100 sm:h-72 lg:h-80">
      <div ref={container} className="h-full w-full" aria-label="Interactive delivery map" tabIndex={0} />
    </div>
    <button className={restaurantControl} type="button" disabled={!mapReady} onClick={() => {
      const current = instance.current?.getCenter().wrap();
      if (!current) return;
      locationRequest.current += 1;
      setLocating(false);
      setPoint({ latitude: current.lat, longitude: current.lng });
      setConfirmed(false);
      change.current?.(undefined);
    }}>Place pin at map center</button>
    <button className={`${restaurantButton} min-h-12 w-full`} type="button" disabled={!point || confirmed || locating} onClick={() => {
      if (!point) return;
      change.current?.(point);
      setConfirmed(true);
    }}>{confirmed ? "Delivery location confirmed" : "Confirm delivery location"}</button>
    {point && (
      <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <p className="font-semibold">
          {confirmed ? "Delivery location confirmed" : "Selected delivery location"}
        </p>
        <p className="mt-1 break-words text-slate-600">
          Latitude: {point.latitude.toFixed(6)}
          <br />
          Longitude: {point.longitude.toFixed(6)}
        </p>
        {point.accuracy != null && (
          <p className="mt-1 text-xs text-slate-500">
            Estimated GPS accuracy: {Math.round(point.accuracy)} metres
          </p>
        )}
      </div>
    )}

    {message && (
      <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm">
        {message}
      </p>
    )}
    <a className="block text-xs underline" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Report a map issue</a>
  </div>;
}
