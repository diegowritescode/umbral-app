import { useCallback, useEffect, useState } from 'react';
import { useConexion } from '@/shared/conexion/useConexion';
import { decidirModo, PLAZO_PARA_SABER_MS, type ModoDelPeaje } from '../model/peaje-por-voz';

/**
 * Which toll this visit gets. Decided once: the first time the radio
 * answers, or when the wait for it runs out. After that the only
 * move is `caerAPreguntas`, for a voice attempt that could not even
 * start. Nothing goes the other way.
 */
export function useModoDelPeaje(plazoMs: number = PLAZO_PARA_SABER_MS, pedido: 'preguntas' | null = null) {
  const conexion = useConexion();
  const [plazoVencido, setPlazoVencido] = useState(false);
  /* Asked for on the way in («Responder preguntas» in Ver opciones):
     the questions from the start, never a call first. */
  const [modo, setModo] = useState<ModoDelPeaje>(pedido ?? 'esperando');

  useEffect(() => {
    const t = setTimeout(() => setPlazoVencido(true), plazoMs);
    return () => clearTimeout(t);
  }, [plazoMs]);

  /* Locked on the first answer. Written during render, which React
     allows for state derived from the current render, rather than in
     an effect that would paint one frame of the wrong screen first. */
  const decidido = decidirModo(conexion, plazoVencido);
  if (modo === 'esperando' && decidido !== 'esperando') setModo(decidido);

  const caerAPreguntas = useCallback(() => setModo('preguntas'), []);

  return { modo, conexion, caerAPreguntas };
}
