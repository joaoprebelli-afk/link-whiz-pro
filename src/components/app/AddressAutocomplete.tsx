/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { loadGoogleMapsAPI } from "@/lib/googleMaps";

export interface AddressData {
  endereco_completo: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  latitude: number;
  longitude: number;
  place_id: string;
}

interface AddressAutocompleteProps {
  onAddressSelect: (address: AddressData) => void;
  defaultValue?: string;
  placeholder?: string;
}

function extractComponent(components: google.maps.GeocoderAddressComponent[], type: string): string {
  const comp = components.find(c => c.types.includes(type));
  return comp?.long_name || '';
}

function extractShortComponent(components: google.maps.GeocoderAddressComponent[], type: string): string {
  const comp = components.find(c => c.types.includes(type));
  return comp?.short_name || '';
}

export const AddressAutocomplete = ({ onAddressSelect, defaultValue = '', placeholder = 'Digite o endereço do imóvel...' }: AddressAutocompleteProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [value, setValue] = useState(defaultValue);
  const [apiLoaded, setApiLoaded] = useState(false);

  useEffect(() => {
    loadGoogleMapsAPI()
      .then(() => setApiLoaded(true))
      .catch(err => console.error('Google Maps load error:', err));
  }, []);

  useEffect(() => {
    if (!apiLoaded || !inputRef.current || autocompleteRef.current) return;

    // Small delay to ensure DOM is fully ready inside Dialog/Modal
    const timer = setTimeout(() => {
      if (!inputRef.current) return;

      const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
        componentRestrictions: { country: 'br' },
        types: ['address'],
        fields: ['formatted_address', 'address_components', 'geometry', 'place_id'],
      });

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        console.log('Place selected:', place);
        if (!place.geometry?.location || !place.address_components) return;

        const components = place.address_components;
        const bairro = extractComponent(components, 'sublocality_level_1') || extractComponent(components, 'sublocality');
        const cidade = extractComponent(components, 'administrative_area_level_2') || extractComponent(components, 'locality');
        const estado = extractShortComponent(components, 'administrative_area_level_1');
        const cep = extractComponent(components, 'postal_code');

        const data: AddressData = {
          endereco_completo: place.formatted_address || '',
          bairro,
          cidade,
          estado,
          cep,
          latitude: place.geometry.location.lat(),
          longitude: place.geometry.location.lng(),
          place_id: place.place_id || '',
        };

        setValue(data.endereco_completo);
        onAddressSelect(data);
      });

      autocompleteRef.current = autocomplete;

      // Hide Google Maps error banner
      const hideErrors = () => {
        document.querySelectorAll('.dismissButton, .gm-err-container').forEach(el => el.remove());
      };
      hideErrors();
      const observer = new MutationObserver(hideErrors);
      observer.observe(document.body, { childList: true, subtree: true });

      // Cleanup observer on unmount
      const cleanup = () => observer.disconnect();
      (inputRef.current as any).__cleanupObserver = cleanup;
    }, 150);

    return () => {
      clearTimeout(timer);
      if (inputRef.current && (inputRef.current as any).__cleanupObserver) {
        (inputRef.current as any).__cleanupObserver();
      }
    };
  }, [apiLoaded]);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

  return (
    <Input
      ref={inputRef}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder={placeholder}
      autoComplete="off"
    />
  );
};
