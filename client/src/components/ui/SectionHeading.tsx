import { ReactNode } from 'react';

interface Props { eyebrow: string; title: ReactNode; text?: ReactNode; light?: boolean; center?: boolean; id?: string }

export function SectionHeading({ eyebrow, title, text, light, center, id }: Props) {
  return (
    <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className={`eyebrow flex items-center gap-3 ${center ? 'justify-center' : ''}`}>
        <span className="h-0.5 w-8 rounded bg-cobre" aria-hidden="true" />{eyebrow}
      </p>
      <h2 id={id} className={`mt-3 text-[1.9rem] font-extrabold leading-[1.1] sm:text-4xl ${light ? 'text-branco' : 'text-petroleo'}`}>{title}</h2>
      {text && <p className={`mt-4 text-base leading-relaxed ${light ? 'text-branco/75' : 'text-petroleo/70'}`}>{text}</p>}
    </div>
  );
}
