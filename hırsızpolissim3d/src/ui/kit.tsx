import type { ReactNode } from 'react';

export function Btn({ children, onClick, kind = 'normal', disabled, className = '' }: { children: ReactNode; onClick?: () => void; kind?: 'normal' | 'gold' | 'danger' | 'ghost'; disabled?: boolean; className?: string }) {
  const k = {
    normal: 'bg-slate-700/90 hover:bg-slate-600 text-white border-slate-500',
    gold: 'bg-amber-500 hover:bg-amber-400 text-slate-900 border-amber-300 font-bold',
    danger: 'bg-red-700 hover:bg-red-600 text-white border-red-400',
    ghost: 'bg-transparent hover:bg-white/10 text-slate-200 border-slate-500',
  }[kind];
  return (
    <button disabled={disabled} onClick={onClick}
      className={`px-4 py-2 rounded-md border text-sm transition select-none disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${k} ${className}`}>
      {children}
    </button>
  );
}

export function Modal({ title, children, onClose, wide, tall, footer, z = 50 }: { title?: string; children: ReactNode; onClose?: () => void; wide?: boolean; tall?: boolean; footer?: ReactNode; z?: number }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3" style={{ zIndex: z }}>
      <div className={`bg-slate-900/95 border border-slate-600 rounded-xl shadow-2xl text-slate-100 flex flex-col max-h-[94vh] w-full ${wide ? 'max-w-6xl' : 'max-w-2xl'} ${tall ? 'h-[90vh]' : ''}`}>
        {title && (
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-700 bg-gradient-to-r from-blue-950 to-slate-900 rounded-t-xl">
            <h2 className="font-bold tracking-wide text-amber-300">{title}</h2>
            {onClose && <button onClick={onClose} className="text-slate-300 hover:text-white text-xl leading-none px-2" aria-label="Kapat">✕</button>}
          </div>
        )}
        <div className="p-5 overflow-y-auto flex-1 min-h-0">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-700 flex gap-2 justify-end flex-wrap">{footer}</div>}
      </div>
    </div>
  );
}

export function Slider({ label, value, min, max, step = 0.01, onChange, fmt }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className="flex items-center gap-3 text-sm py-1">
      <span className="w-48 shrink-0 text-slate-300">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="flex-1 accent-amber-400" />
      <span className="w-14 text-right tabular-nums text-amber-200">{fmt ? fmt(value) : Math.round(value * 100) + '%'}</span>
    </label>
  );
}

export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-center gap-3 text-sm py-1 cursor-pointer">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-amber-400" />
      <span className="text-slate-200">{label}</span>
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function Select<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <label className="flex items-center gap-3 text-sm py-1">
      <span className="w-48 shrink-0 text-slate-300">{label}</span>
      <select value={String(value)} onChange={(e) => { const o = options.find((x) => String(x[0]) === e.target.value)!; onChange(o[0]); }}
        className="flex-1 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-slate-100">
        {options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
    </label>
  );
}
