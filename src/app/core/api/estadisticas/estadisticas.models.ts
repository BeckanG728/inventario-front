// src/app/core/api/estadisticas/estadisticas.models.ts

/** Valores válidos para la granularidad de estadísticas — §10.1 */
export type Granularidad = 'DAY' | 'WEEK' | 'MONTH';

/** Parámetros de consulta para GET /api/estadisticas — §10.1 */
export interface EstadisticasParams {
  from: string;              // yyyy-MM-dd, obligatorio
  to: string;                // yyyy-MM-dd, obligatorio
  granularity: Granularidad; // obligatorio
}

/** Parámetros de `GET /api/estadisticas/por-tipo`. `productoId` es opcional. */
export interface EstadisticasPorTipoParams extends EstadisticasParams {
  productoId?: number | null;
}

/**
 * Un período de `GET /api/estadisticas/por-tipo`. Los valores son UNIDADES, no conteos:
 * `entrada` (unidades ingresadas), `consumo` (unidades retiradas) y `ajuste`
 * (valor absoluto de la variación). `fecha` es el inicio del período (`yyyy-MM-dd`).
 */
export interface EstadisticasTipoPunto {
  fecha: string;
  entrada: number;
  consumo: number;
  ajuste: number;
  /** Campos de costo incorporados por el backend. Opcionales por compatibilidad. */
  costoEntradas?: number;
  costoConsumos?: number;
  costoAjustes?: number;
}

