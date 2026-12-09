import { useState } from 'react';
import { MapPin } from 'lucide-react';

const DESTINATION_THEMES = {
  manali: {
    url: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-sky-900 via-indigo-900 to-slate-900',
  },
  jaipur: {
    url: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-amber-900 via-rose-900 to-slate-900',
  },
  rishikesh: {
    url: 'https://images.unsplash.com/photo-1591018653367-9c01498b3320?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-teal-900 via-cyan-900 to-slate-900',
  },
  goa: {
    url: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-cyan-900 via-blue-900 to-slate-900',
  },
  kerala: {
    url: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-emerald-900 via-teal-900 to-slate-900',
  },
  ladakh: {
    url: 'https://images.unsplash.com/photo-1589793907316-f94025b46850?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-indigo-900 via-purple-900 to-slate-900',
  },
  udaipur: {
    url: 'https://images.unsplash.com/photo-1585135497273-1a86b09fe70e?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-violet-900 via-blue-900 to-slate-900',
  },
  varanasi: {
    url: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=900&q=80',
    gradient: 'from-orange-900 via-amber-900 to-slate-900',
  },
};

const FALLBACK_URLS = [
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80',
];

export default function DestinationImage({ destination = '', alt, className = 'h-44 w-full' }) {
  const [imgError, setImgError] = useState(false);

  const key = destination.toLowerCase();
  const matchedKey = Object.keys(DESTINATION_THEMES).find((k) => key.includes(k));
  const hash = destination.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const theme = matchedKey
    ? DESTINATION_THEMES[matchedKey]
    : {
        url: FALLBACK_URLS[hash % FALLBACK_URLS.length],
        gradient: 'from-violet-900 via-blue-900 to-slate-900',
      };

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${theme.gradient} ${className}`}>
      {!imgError ? (
        <img
          src={theme.url}
          alt={alt || `${destination} scenic view`}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="h-full w-full flex flex-col items-center justify-center p-4 text-center">
          <MapPin className="w-8 h-8 text-cyan-300/80 mb-2" aria-hidden="true" />
          <span className="text-sm font-semibold text-white/90">{destination || 'Destination'}</span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#060914] via-[#060914]/25 to-transparent pointer-events-none" />
    </div>
  );
}
