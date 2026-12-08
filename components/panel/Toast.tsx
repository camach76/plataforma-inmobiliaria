'use client';
import { useCallback, useRef, useState } from 'react';

export function useToast() {
  const [texto, setTexto] = useState('');
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mostrar = useCallback((x: string) => {
    setTexto(x);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setTexto(''), 2600);
  }, []);
  return [texto ? <div className="toast" role="status">{texto}</div> : null, mostrar] as const;
}
