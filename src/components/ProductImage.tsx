import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className = 'aspect-[4/3] w-full' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  const validSrc = src && src.trim() ? src.trim() : '';

  if (!validSrc || failed) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center bg-[#DCFCE7]/55 text-[#166534] rounded-xl`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-10 h-10 opacity-80" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden rounded-xl bg-[#F8FAFC]`}>
      <img
        src={validSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
