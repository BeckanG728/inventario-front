// src/app/core/api/productos/productos-api.ts
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-config';
import { PaginaResponse } from '../pagina.models';
import { paginaSegura, tamanoSeguro } from '../paginacion';
import {
  CreateProductoRequest,
  ProductoResponse,
  StockMinimoRequest,
  UpdateProductoRequest
} from './productos.models';

export interface ListarProductosParams {
  page?: number;
  size?: number;
  nombre?: string;
  categoria?: number;
  codigo?: string;
  proveedor?: number;
  unidadBaseId?: number;
  activo?: boolean;
  stockCritico?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProductosApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

    /** GET /api/movimientos/productos-frecuentes — 5 productos con más entradas en 90 días. */
  getProductosFrecuentes(): Observable<ProductoResponse[]> {
    return this.http.get<ProductoResponse[]>(`${this.baseUrl}/movimientos/productos-frecuentes`);
  }

  listar(params: ListarProductosParams = {}): Observable<PaginaResponse<ProductoResponse>> {
    let httpParams = new HttpParams();

    if (params.page !== undefined && params.page !== null) {
      httpParams = httpParams.set('page', paginaSegura(params.page).toString());
    }
    if (params.size !== undefined && params.size !== null) {
      httpParams = httpParams.set('size', tamanoSeguro(params.size).toString());
    }
    if (params.nombre && params.nombre.trim()) {
      httpParams = httpParams.set('nombre', params.nombre.trim());
    }
    if (params.categoria !== undefined && params.categoria !== null && params.categoria > 0) {
      httpParams = httpParams.set('categoria', params.categoria.toString());
    }
    if (params.codigo && params.codigo.trim()) {
      httpParams = httpParams.set('codigo', params.codigo.trim());
    }
    if (params.proveedor !== undefined && params.proveedor !== null && params.proveedor > 0) {
      httpParams = httpParams.set('proveedor', params.proveedor.toString());
    }
    if (params.unidadBaseId !== undefined && params.unidadBaseId !== null && params.unidadBaseId > 0) {
      httpParams = httpParams.set('unidadBaseId', params.unidadBaseId.toString());
    }
    if (params.activo !== undefined && params.activo !== null) {
      httpParams = httpParams.set('activo', String(params.activo));
    }
    if (params.stockCritico !== undefined && params.stockCritico !== null) {
      httpParams = httpParams.set('stockCritico', String(params.stockCritico));
    }

    return this.http.get<PaginaResponse<ProductoResponse>>(`${this.baseUrl}/productos`, {
      params: httpParams
    });
  }

  crear(body: CreateProductoRequest): Observable<ProductoResponse> {
    return this.http.post<ProductoResponse>(`${this.baseUrl}/productos`, body);
  }

  actualizar(id: number, body: UpdateProductoRequest): Observable<ProductoResponse> {
    return this.http.put<ProductoResponse>(`${this.baseUrl}/productos/${id}`, body);
  }

  actualizarStockMinimo(id: number, body: StockMinimoRequest): Observable<ProductoResponse> {
    return this.http.put<ProductoResponse>(`${this.baseUrl}/productos/${id}/stock-minimo`, body);
  }

  cambiarEstado(id: number, activo: boolean): Observable<ProductoResponse> {
    return this.http.patch<ProductoResponse>(`${this.baseUrl}/productos/${id}/status`, { activo });
  }
}
