import { useEffect, useState } from 'react';
import { Pill, Droplets, FlaskConical } from 'lucide-react';
import { getPhotoUrl } from '../utils/photos';

export function BrandMark({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" rx="22" fill="#0D9488" />
      <circle cx="50" cy="21" r="4" fill="#FFFFFF" />
      <path
        d="M32 48c0-13.5 8-24 18-24s18 10.5 18 24c0 9 4 14 8 18H24c4-4 8-9 8-18z"
        fill="#FFFFFF"
      />
      <rect x="25" y="64" width="50" height="6" rx="3" fill="#FFFFFF" />
      <rect x="42.5" y="73" width="15" height="8" rx="4" fill="#FFFFFF" />
    </svg>
  );
}

export function MedThumbnail({ photoId, form, className = 'w-11 h-11' }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    if (!photoId) {
      setUrl(null);
      return;
    }
    getPhotoUrl(photoId).then((res) => {
      if (active && res) {
        objectUrl = res;
        setUrl(res);
      }
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={`${className} rounded-2xl object-cover bg-slate-100 shrink-0`}
      />
    );
  }

  const Icon = form === 'drops' ? Droplets : form === 'syrup' ? FlaskConical : Pill;
  return (
    <div
      className={`${className} rounded-2xl bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center shrink-0`}
    >
      <Icon className="w-5 h-5" />
    </div>
  );
}
