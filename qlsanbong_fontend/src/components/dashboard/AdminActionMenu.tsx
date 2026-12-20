import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Menu } from 'lucide-react';

interface AdminActionMenuProps {
  isDarkMode: boolean;
  enabled?: boolean;
  label?: string;
  children: React.ReactNode;
}

export default function AdminActionMenu({
  isDarkMode,
  enabled = true,
  label = 'Thao tác',
  children,
}: AdminActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number }>({ right: 16 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleScroll = () => setIsOpen(false);

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);

  if (!enabled) {
    return <div className="inline-flex items-center justify-end gap-2">{children}</div>;
  }

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const right = Math.max(8, window.innerWidth - rect.right);
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 180 && rect.top > 180) {
      setPos({ bottom: window.innerHeight - rect.top + 6, right });
    } else {
      setPos({ top: rect.bottom + 6, right });
    }
    setIsOpen(true);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`p-1.5 rounded-lg border transition-all cursor-pointer inline-flex items-center justify-center ${
          isOpen
            ? isDarkMode
              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
              : 'bg-emerald-50 border-emerald-500 text-emerald-700'
            : isDarkMode
              ? 'bg-[#070d1e] border-emerald-800/50 text-slate-200 hover:border-emerald-500 hover:text-emerald-300'
              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 hover:border-slate-300'
        }`}
      >
        <Menu className="w-3.5 h-3.5" />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('select, input, textarea')) return;
              setIsOpen(false);
            }}
            style={{
              position: 'fixed',
              top: pos.top,
              bottom: pos.bottom,
              right: pos.right,
              zIndex: 9999,
            }}
            className={`min-w-[116px] max-w-[185px] rounded-lg border p-1 shadow-xl flex flex-col gap-0.5 text-left [&_button]:text-[11px] [&_button]:leading-tight [&_button]:px-2 [&_button]:py-1 [&_button]:rounded-md [&>button]:w-full [&>button]:justify-start [&>button]:text-left [&>a]:w-full [&>a]:justify-start [&>a]:text-left [&>a]:rounded-md [&>a]:px-2 [&>a]:py-1 [&>a]:text-[11px] [&>a]:leading-tight ${
              isDarkMode
                ? 'bg-[#0b132b] border-emerald-800/60 text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            {children}
          </div>,
          document.body
        )}
    </>
  );
}
