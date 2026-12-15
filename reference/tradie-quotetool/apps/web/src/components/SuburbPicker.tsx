'use client';

import { useMemo, useState } from 'react';
import { Mic, Search, MapPin } from 'lucide-react';

// Local example suburbs for the picker list. The visitor always types first —
// "Near me" is just a fast option, never the only way.
export const SAMPLE_SUBURBS = [
  'Carlton 3053 VIC',
  'Brunswick 3056 VIC',
  'Richmond 3121 VIC',
  'Fitzroy 3065 VIC',
  'Geelong 3220 VIC',
  'Ballarat 3350 VIC',
  'Bendigo 3550 VIC',
  'Sydney 2000 NSW',
  'Parramatta 2150 NSW',
  'Newcastle 2300 NSW',
  'Brisbane 4000 QLD',
  'Ipswich 4305 QLD',
  'Perth 6000 WA',
  'Fremantle 6160 WA',
  'Adelaide 5000 SA',
  'Hobart 7000 TAS',
  'Darwin 0800 NT',
  'Canberra 2600 ACT',
  'Ponsonby 1011 NZ',
  'Camden NW1 UK',
  'Austin 78701 USA',
];

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: (event: {
    results: { [index: number]: { [index: number]: { transcript: string } } };
  }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
};

export default function SuburbPicker({
  value,
  onChange,
  id = 'suburb',
  label = 'Suburb or postcode',
  hint = 'Type a suburb or postcode and pick from the list — e.g. Carlton 3053.',
}: {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  hint?: string;
}) {
  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [nearMeState, setNearMeState] = useState<'idle' | 'locating' | 'unavailable'>('idle');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return SAMPLE_SUBURBS.filter((s) => s.toLowerCase().includes(q)).slice(0, 6);
  }, [query]);

  function startListening() {
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      SpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) {
      setListening(true);
      setTimeout(() => setListening(false), 1500);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = 'en-AU';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      onChange(spoken); // fills the box only — never runs the search by itself
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  function useNearMe() {
    if (!navigator.geolocation) {
      setNearMeState('unavailable');
      return;
    }
    setNearMeState('locating');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
          if (!key) throw new Error('no key');
          const res = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${position.coords.latitude},${position.coords.longitude}&key=${key}`
          );
          if (!res.ok) throw new Error(`Geocoding failed: HTTP ${res.status}`);
          const data = await res.json();
          const component = data?.results?.[0]?.address_components?.find((c: { types: string[] }) =>
            c.types.includes('postal_code')
          );
          const locality = data?.results?.[0]?.address_components?.find((c: { types: string[] }) =>
            c.types.includes('locality')
          );
          if (locality?.long_name) {
            onChange(`${locality.long_name} ${component?.long_name ?? ''}`.trim());
            setNearMeState('idle');
          } else {
            setNearMeState('unavailable');
          }
        } catch {
          setNearMeState('unavailable');
        }
      },
      () => setNearMeState('unavailable'),
      { timeout: 8000 }
    );
  }

  return (
    <div>
      <label className="mb-1 block text-sm font-bold" htmlFor={id}>
        {label}
      </label>
      <p className="mb-1 text-xs text-slate-500">{hint}</p>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setQuery(e.target.value);
          }}
          placeholder="Type a suburb or postcode"
          className="min-w-0 flex-1 rounded-xl border-2 border-slate-300 p-3"
        />
        <button
          type="button"
          onClick={useNearMe}
          className="flex items-center gap-1 rounded-xl border-2 border-slate-300 px-3 text-sm font-bold hover:bg-slate-100"
        >
          <MapPin size={16} />
          {nearMeState === 'locating' ? 'Finding...' : 'Near me'}
        </button>
        <button
          type="button"
          onClick={startListening}
          aria-label="Voice fill"
          className="flex items-center gap-1 rounded-xl border-2 border-slate-300 px-3 text-sm font-bold hover:bg-slate-100"
        >
          <Mic size={18} /> {listening ? 'Listening...' : 'Voice'}
        </button>
        <button
          type="button"
          onClick={() => setQuery(value)}
          className="flex items-center gap-1 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white"
        >
          <Search size={16} /> Search
        </button>
      </div>
      {nearMeState === 'unavailable' && (
        <p className="mt-1 text-xs text-amber-700">
          Could not find your location — please type your suburb or postcode instead.
        </p>
      )}
      {matches.length > 0 && (
        <div className="mt-2 rounded-xl border border-slate-200 bg-white">
          {matches.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                onChange(s);
                setQuery('');
              }}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
