import React, { useContext } from 'react';
import { Check, X } from 'lucide-react';
import { AppCtx } from '../context/AppContext';
import { COLOR_THEMES } from '../data';

export const Logo: React.FC<{ compact?: boolean; dark?: boolean }> = ({ compact = false, dark = false }) => {
  const ctx = useContext(AppCtx);
  const isTealFamily = ctx?.colorTheme && ctx.colorTheme !== 'camel';
  const lightLogo = isTealFamily ? '/assets/aistudio/emahad_logo_teal.png' : '/assets/aistudio/emahad_logo_camel.png';
  const darkLogo = isTealFamily ? '/assets/aistudio/emahad_logo_sand.png' : '/assets/aistudio/emahad_logo_gold.png';

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <div
        className={`w-10 h-10 rounded-xl p-1.5 flex items-center justify-center shadow-sm shrink-0 overflow-hidden border ${
          dark
            ? 'bg-brand-950/90 border-brand-700/60'
            : 'bg-brand-50 border-brand-200 dark:bg-brand-950/90 dark:border-brand-700/60'
        }`}
      >
        {dark ? (
          <img src={darkLogo} alt="eMahad Logo" className="w-full h-full object-contain" />
        ) : (
          <>
            <img src={lightLogo} alt="eMahad Logo" className="w-full h-full object-contain dark:hidden" />
            <img src={darkLogo} alt="eMahad Logo" className="w-full h-full object-contain hidden dark:block" />
          </>
        )}
      </div>
      {!compact && (
        <div className="leading-tight whitespace-nowrap">
          <div className={`font-bold text-base tracking-tight ${dark ? 'text-white' : 'text-slate-900 dark:text-white'}`}>eMahad</div>
          <div className="text-[10px] uppercase tracking-widest text-brand-600 dark:text-brand-300 font-semibold">Islamic Seminary</div>
        </div>
      )}
    </div>
  );
};

export const ThemeColorPicker: React.FC = () => {
  const ctx = useContext(AppCtx);
  if (!ctx) return null;
  const { colorTheme, setColorTheme, addToast } = ctx;

  return (
    <div className="space-y-2.5">
      <div className="text-xs font-bold text-stone-700 dark:text-stone-200">Optional Palette Color Theme</div>
      <div className="grid sm:grid-cols-2 gap-2.5">
        {COLOR_THEMES.map((ct) => {
          const active = colorTheme === ct.id;
          return (
            <button
              key={ct.id}
              type="button"
              onClick={() => {
                setColorTheme(ct.id);
                addToast(`Theme palette switched to ${ct.name}`);
              }}
              className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-start transition ${
                active
                  ? 'border-brand-700 bg-brand-50 dark:bg-brand-900/40 ring-1 ring-brand-600/40'
                  : 'border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/60 hover:border-brand-400'
              }`}
            >
              <div className="min-w-0">
                <div className="font-bold text-xs text-stone-900 dark:text-white flex items-center gap-1.5">
                  <span className="truncate">{ct.name}</span>
                  {active && <Check className="w-3.5 h-3.5 text-brand-700 dark:text-brand-300 shrink-0" />}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">{ct.subtitle}</div>
              </div>
              <div className="flex items-center -space-x-1 shrink-0">
                {ct.swatches.map((hex) => (
                  <span
                    key={hex}
                    title={hex}
                    className="w-5 h-5 rounded-full border border-white dark:border-stone-900 shadow-sm"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export type BadgeVariant = 'camel' | 'gold' | 'red' | 'blue' | 'neutral';

export const Badge: React.FC<{ children: React.ReactNode; variant?: BadgeVariant }> = ({ children, variant = 'neutral' }) => {
  const cls: Record<BadgeVariant, string> = {
    camel: 'bg-brand-100 text-brand-700 dark:bg-brand-900/70 dark:text-brand-200 border-brand-200 dark:border-brand-700',
    gold: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    red: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    blue: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${cls[variant]}`}>
      {children}
    </span>
  );
};

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'gold' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Btn: React.FC<BtnProps> = ({ children, variant = 'primary', size = 'md', className = '', ...props }) => {
  const v = {
    primary: 'bg-brand-700 hover:bg-brand-800 text-white shadow-sm dark:bg-brand-500 dark:hover:bg-brand-600',
    secondary: 'bg-brand-shell hover:bg-stone-800 text-white dark:bg-stone-700 dark:hover:bg-stone-600',
    gold: 'bg-gradient-to-r from-brand-400 to-brand-300 hover:brightness-105 text-brand-950 font-bold shadow-sm',
    outline: 'border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200',
    ghost: 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white',
  }[variant];
  const s = { sm: 'px-3 py-1.5 text-xs rounded-lg', md: 'px-4 py-2 text-sm rounded-xl', lg: 'px-6 py-3 text-sm rounded-xl' }[size];
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-semibold transition active:scale-[0.99] disabled:opacity-50 whitespace-nowrap shrink-0 ${v} ${s} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`w-full ${maxWidth} bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden my-8`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800">
          <h3 className="font-bold text-base text-stone-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-stone-500 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>
        <div className="p-5 max-h-[78vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  delta?: string;
  icon: React.ReactNode;
  accent?: 'camel' | 'gold' | 'navy';
}> = ({ label, value, delta, icon, accent = 'camel' }) => (
  <div className="bg-white dark:bg-stone-900 rounded-2xl p-5 border border-stone-200/80 dark:border-stone-800 shadow-sm hover:shadow-md transition">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{label}</p>
        <p className="text-2xl font-extrabold mt-1 text-stone-900 dark:text-white tabular-nums">{value}</p>
      </div>
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          accent === 'gold'
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
            : accent === 'navy'
            ? 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-200'
            : 'bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200'
        }`}
      >
        {icon}
      </div>
    </div>
    {delta && <p className="text-xs mt-3 text-brand-600 dark:text-brand-300 font-semibold">{delta}</p>}
  </div>
);
