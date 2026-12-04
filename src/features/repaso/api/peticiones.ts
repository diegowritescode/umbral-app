import { pedir } from '@/core/http/cliente';
import { cuaderno, repasado, repaso } from './esquemas';
import type { Area } from '@/shared/model/ingles';

export function leerRepaso(params: { area?: Area } = {}) {
  const cola = params.area ? `?area=${params.area}` : '';
  return pedir({ ruta: `/api/repaso${cola}`, esquema: repaso });
}

export function leerCuaderno() {
  return pedir({ ruta: '/api/errores', esquema: cuaderno });
}

export function marcarRepasado(id: string) {
  return pedir({ ruta: `/api/errores/${id}/repasado`, metodo: 'POST', cuerpo: {}, esquema: repasado });
}
