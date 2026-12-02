import React, { useContext } from 'react';
import { Check, X } from 'lucide-react';
import { AppCtx } from '../context/AppContext';
import { COLOR_THEMES } from '../data';

export const Logo: React.FC<{ compact?: boolean; dark?: boolean }> = ({ compact = false, dark = false }) => {
  const ctx = useContext(AppCtx);
  const isWarmBronze = ctx?.colorTheme === 'sand-sage';
  const lightLogo = '/assets/aistudio/emahad_logo_camel.png';
  const darkLogo = isWarmBronze ? '/assets/aistudio/emahad_logo_gold.png' : '/assets/aistudio/emahad_logo_sand.png';

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <div
        className={`w-9 h-9 rounded-xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden border ${
          dark
            ? 'bg-white/10 border-white/15'
            : 'bg-[#ECE6D9]/70 border-[#C3C6BF]/80 dark:bg-white/10 dark:border-white/15'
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
        <span className={`font-extrabold text-base tracking-tight whitespace-nowrap ${dark ? 'text-[#ECE6D9]' : 'text-[#33312E] dark:text-[#ECE6D9]'}`}>
          eMahad
        </span>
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
      <div className="text-xs font-bold text-[#33312E] dark:text-[#ECE6D9]">Color Theme Palette</div>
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
                  ? 'border-brand-600 bg-[#ECE6D9]/80 dark:bg-[#3A3733] ring-1 ring-brand-600/30'
                  : 'border-[#C3C6BF]/70 dark:border-[#4D4A45] bg-[#F5F2EB] dark:bg-[#33312E] hover:border-[#879681]'
              }`}
            >
              <div className="min-w-0">
                <div className="font-bold text-xs text-[#33312E] dark:text-[#ECE6D9] flex items-center gap-1.5">
                  <span className="truncate">{ct.name}</span>
                  {active && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" strokeWidth={2} />}
                </div>
                <div className="text-[11px] text-[#66625C] dark:text-[#C3C6BF] truncate mt-0.5">{ct.subtitle}</div>
              </div>
              <div className="flex items-center -space-x-1 shrink-0">
                {ct.swatches.map((hex) => (
                  <span
                    key={hex}
                    title={hex}
                    className="w-5 h-5 rounded-full border border-white dark:border-[#33312E] shadow-sm"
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
    camel: 'bg-[#ECE6D9] text-[#23645C] dark:bg-[#23645C]/30 dark:text-[#DFC387] border-[#C3C6BF]/80 dark:border-[#23645C]/50',
    gold: 'bg-[#F3EBDA] text-[#7D6129] dark:bg-[#BC984E]/20 dark:text-[#E7CF9B] border-[#BC984E]/45 dark:border-[#BC984E]/40',
    red: 'bg-[#FDECEC] text-[#B83B3E] dark:bg-[#4A2626] dark:text-[#F5B7B7] border-[#F4C4C4] dark:border-[#6E3838]',
    blue: 'bg-[#E5EAE3] text-[#4C5B47] dark:bg-[#879681]/25 dark:text-[#DCE2D9] border-[#879681]/45 dark:border-[#879681]/40',
    neutral: 'bg-[#ECE6D9]/70 text-[#33312E] dark:bg-[#3D3A36] dark:text-[#ECE6D9] border-[#C3C6BF]/80 dark:border-[#524E49]',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${cls[variant]}`}>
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
    primary: 'bg-brand-600 hover:bg-brand-700 text-[#FAF8F4] shadow-xs dark:bg-brand-600 dark:hover:bg-brand-500',
    secondary: 'bg-[#879681] hover:bg-[#768670] text-white dark:bg-[#5E6F58] dark:hover:bg-[#6E8068]',
    gold: 'bg-[#BC984E] hover:bg-[#AA8740] text-[#FAF8F4] font-bold shadow-xs',
    outline: 'border border-[#C3C6BF] dark:border-[#524E49] bg-white dark:bg-[#33312E] hover:bg-[#ECE6D9]/60 dark:hover:bg-[#3D3A36] text-[#33312E] dark:text-[#ECE6D9]',
    ghost: 'hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36] text-[#33312E] dark:text-[#ECE6D9]',
    danger: 'bg-[#FDECEC] hover:bg-[#FAD6D6] text-[#B83B3E] border border-[#F2BCBC] dark:bg-[#4A2626] dark:hover:bg-[#5E3030] dark:text-[#F7C3C3] dark:border-[#783E3E] shadow-xs',
  }[variant];
  const s = { sm: 'px-3 py-1.5 text-xs rounded-lg', md: 'px-4 py-2 text-xs sm:text-sm rounded-xl', lg: 'px-5 py-2.5 text-sm rounded-xl' }[size];
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-semibold transition active:scale-[0.99] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer ${v} ${s} ${className}`}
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
    <div className="fixed inset-0 z-50 bg-[#33312E]/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`w-full ${maxWidth} bg-white dark:bg-[#33312E] rounded-2xl border border-[#C3C6BF] dark:border-[#4D4A45] shadow-2xl overflow-hidden my-8`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#C3C6BF]/70 dark:border-[#4D4A45]">
          <h3 className="font-bold text-base text-[#33312E] dark:text-[#ECE6D9]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36] flex items-center justify-center text-[#66625C] dark:text-[#C3C6BF] transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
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
  <div className="bg-white dark:bg-[#33312E] rounded-2xl p-5 border border-[#C3C6BF]/80 dark:border-[#4D4A45] hover:border-[#879681] dark:hover:border-[#879681] transition">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-[#66625C] dark:text-[#C3C6BF]">{label}</p>
        <p className="text-2xl font-bold tracking-tight mt-1 text-[#33312E] dark:text-[#ECE6D9] tabular-nums">{value}</p>
      </div>
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
          accent === 'gold'
            ? 'bg-[#F3EBDA] text-[#8C6D32] border-[#BC984E]/45 dark:bg-[#BC984E]/20 dark:text-[#E7CF9B] dark:border-[#BC984E]/40'
            : accent === 'navy'
            ? 'bg-[#ECE6D9] text-[#33312E] border-[#C3C6BF] dark:bg-[#3D3A36] dark:text-[#ECE6D9] dark:border-[#524E49]'
            : 'bg-[#ECE6D9]/80 text-[#23645C] border-[#C3C6BF] dark:bg-[#23645C]/30 dark:text-[#DFC387] dark:border-[#23645C]/50'
        }`}
      >
        {icon}
      </div>
    </div>
    {delta && <p className="text-[11px] mt-3 text-[#66625C] dark:text-[#C3C6BF] font-medium">{delta}</p>}
  </div>
);
