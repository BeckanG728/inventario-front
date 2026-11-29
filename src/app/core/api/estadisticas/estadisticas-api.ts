// src/app/core/api/estadisticas/estadisticas-api.ts
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-config';
import {
  EstadisticasPorTipoParams,
  EstadisticasTipoPunto
} from './estadisticas.models';

@Injectable({ providedIn: 'root' })
export class EstadisticasApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /**
   * GET /api/estadisticas/por-tipo — unidades por período y tipo de movimiento.
   * Extensión incorporada en `ref/design`; no aparece aún en CATALOGO_ENDPOINTS §10.
   */
  getPorTipo(params: EstadisticasPorTipoParams): Observable<EstadisticasTipoPunto[]> {
    let httpParams = new HttpParams()
      .set('from', params.from)
      .set('to', params.to)
      .set('granularity', params.granularity);
    if (params.productoId) {
      httpParams = httpParams.set('productoId', params.productoId);
    }
    return this.http.get<EstadisticasTipoPunto[]>(`${this.baseUrl}/estadisticas/por-tipo`, {
      params: httpParams
    });
  }
}
