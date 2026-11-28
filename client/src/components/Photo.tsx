import { useEffect, useState } from 'react';

interface Props { srcs: string[]; alt: string; fit?: 'contain' | 'cover'; className?: string; eager?: boolean; width?: number; height?: number; sizes?: string }

/** Tenta cada fonte em ordem; sem nenhuma disponível, mostra um aviso honesto em vez de um símbolo genérico. */
export function Photo({ srcs, alt, fit = 'contain', className = '', eager, width = 1200, height = 900, sizes }: Props) {
  const key = srcs.join('|');
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [key]);
  const src = srcs[i];
  if (!src) {
    return <div className="flex h-full w-full items-center justify-center bg-areia/60 px-4 text-center text-xs font-semibold uppercase tracking-wider text-petroleo/45">Fotografia em breve</div>;
  }
  return (
    <img key={src} src={src} alt={alt} width={width} height={height} sizes={sizes} loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setI((n) => n + 1)} className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${className}`} />
  );
}

export function useImageAvailable(src: string): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setOk(true);
    img.onerror = () => alive && setOk(false);
    img.src = src;
    return () => { alive = false; };
  }, [src]);
  return ok;
}
