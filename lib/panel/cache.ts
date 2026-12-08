import 'server-only';
import { cache } from 'react';
import { cargarDatosPanel } from '@/lib/panel/datos';

/** Una sola lectura por petición, compartida entre el diseño y la página. */
export const datosPanel = cache(cargarDatosPanel);
