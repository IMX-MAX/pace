"use client";

import { IconCircleCheckFilled } from "@tabler/icons-react";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Spring } from "@/lib/motion/spring";

type ToastItem = { id: number; text: string; icon?: ReactNode };
type ToastFn = (text: string, icon?: ReactNode) => void;

const ToastContext = createContext<ToastFn>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const toast = useCallback<ToastFn>((text, icon) => {
    const id = ++nextId.current;
    setItems((list) => [...list, { id, text, icon }]);
  }, []);

  const remove = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {items.map((t) => (
          <Toast key={t.id} item={t} onDone={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function Toast({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const y = new Spring(24, {
      onUpdate: (v) => {
        el.style.translate = `0 ${v}px`;
        el.style.opacity = String(Math.max(0, 1 - v / 24));
      },
    });
    y.set(24);
    y.to(0);
    const timer = window.setTimeout(() => {
      y.onRest = () => onDone(item.id);
      y.to(24);
    }, 2600);
    return () => {
      window.clearTimeout(timer);
      y.stop();
    };
  }, [item.id, onDone]);

  return (
    <div ref={ref} className="toast" role="status">
      {item.icon ?? <IconCircleCheckFilled className="ti" size={16} aria-hidden />}
      <span>{item.text}</span>
    </div>
  );
}
