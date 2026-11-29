// src/app/core/api/operaciones/operaciones-api.ts
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { defer, from, Observable, switchMap, tap } from 'rxjs';
import { SessionStore } from '../../auth/session-store';
import { API_BASE_URL } from '../api-config';
import {
  AjusteRequest,
  ConsumoRequest,
  ConsumoResponse,
  EntradaRequest,
  EntradaResponse,
  MovimientoResponse,
  ProductoFrecuente
} from './operaciones.models';

@Injectable({
  providedIn: 'root'
})
export class OperacionesApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly session = inject(SessionStore);
  /** Reserva cuando localStorage no está disponible (modo privado, storage deshabilitado). */
  private readonly clavesMemoria = new Map<string, string>();

  /**
   * Productos más consumidos por el usuario (GET /api/consumos/productos-frecuentes).
   * Sin parámetros; devuelve hasta 5 filas listas para agregar al carrito.
   */
  getProductosFrecuentes(): Observable<ProductoFrecuente[]> {
    return this.http.get<ProductoFrecuente[]>(`${this.baseUrl}/consumos/productos-frecuentes`);
  }

  /**
   * Registra el consumo de materiales (POST /api/consumos).
   * Descuenta stock atómicamente. Retorna 409 STOCK_INSUFICIENTE si falta inventario.
   */
  registrarConsumo(body: ConsumoRequest): Observable<ConsumoResponse> {
    return this.registrarMovimiento<ConsumoResponse>('/consumos', body);
  }

  /**
   * Registra una entrada por compra a proveedor (POST /api/movimientos/entrada).
   * Incrementa stock y actualiza costo de última compra.
   */
  registrarEntrada(body: EntradaRequest): Observable<EntradaResponse> {
    return this.registrarMovimiento<EntradaResponse>('/movimientos/entrada', body);
  }

  /**
   * Registra un ajuste de stock fijando cantidad física real (POST /api/movimientos/ajuste).
   */
  registrarAjuste(body: AjusteRequest): Observable<MovimientoResponse> {
    return this.registrarMovimiento<MovimientoResponse>('/movimientos/ajuste', body);
  }

  private registrarMovimiento<T>(
    ruta: string,
    body: ConsumoRequest | EntradaRequest | AjusteRequest
  ): Observable<T> {
    return defer(() => {
      const operacion = JSON.stringify([this.session.userId(), ruta, body]);
      return from(this.claveAlmacen(operacion)).pipe(
        switchMap(almacen => from(this.resolverClave(almacen)).pipe(
          switchMap(clave => this.http.post<T>(this.baseUrl + ruta, body, {
            headers: { 'Idempotency-Key': clave }
          }).pipe(
            tap(() => this.liberarClave(almacen, clave))
          ))
        ))
      );
    });
  }

  /** Web Locks hace atómica la lectura/creación de la clave entre pestañas. */
  private async resolverClave(almacen: string): Promise<string> {
    const locks = (navigator as Navigator & { locks?: SharedLock }).locks;
    return locks
      ? locks.request(almacen, () => this.leerOCrearClave(almacen))
      : this.leerOCrearClave(almacen);
  }

  private leerOCrearClave(almacen: string): string {
    const existente = this.leerClave(almacen);
    if (existente) return existente;
    const clave = this.crearClave();
    this.escribirClave(almacen, clave);
    return clave;
  }

  /**
   * Clave de almacenamiento estable por operación, sin guardar el body en claro.
   * SHA-256 evita que dos bodies distintos colisionen en la misma clave (el backend
   * respondería 409 DUPLICATE_RESOURCE). Degradación: FNV-1a solo si Web Crypto no
   * está disponible (contextos no seguros); el backend sigue validando la huella.
   */
  private async claveAlmacen(operacion: string): Promise<string> {
    const datos = new TextEncoder().encode(operacion);
    if (globalThis.crypto?.subtle) {
      const resumen = await crypto.subtle.digest('SHA-256', datos);
      const hex = Array.from(new Uint8Array(resumen), byte =>
        byte.toString(16).padStart(2, '0')).join('');
      return `idempotencia:${hex}`;
    }
    let hash = 2166136261;
    for (let i = 0; i < operacion.length; i++) {
      hash ^= operacion.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `idempotencia:${(hash >>> 0).toString(16)}`;
  }

  /** localStorage se comparte entre pestañas; si no está disponible, se usa la reserva en memoria. */
  private leerClave(almacen: string): string | null {
    try {
      return localStorage.getItem(almacen);
    } catch {
      return this.clavesMemoria.get(almacen) ?? null;
    }
  }

  private escribirClave(almacen: string, clave: string): void {
    try {
      localStorage.setItem(almacen, clave);
    } catch {
      this.clavesMemoria.set(almacen, clave);
    }
  }

  private liberarClave(almacen: string, clave: string): void {
    try {
      if (localStorage.getItem(almacen) === clave) {
        localStorage.removeItem(almacen);
      }
    } catch {
      if (this.clavesMemoria.get(almacen) === clave) {
        this.clavesMemoria.delete(almacen);
      }
    }
  }

  private crearClave(): string {
    // También funciona en instalaciones locales que sirven Angular por HTTP.
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }
}

/** Subconjunto de la Web Locks API usado para sincronizar claves entre pestañas. */
interface SharedLock {
  request<T>(name: string, callback: () => T | PromiseLike<T>): Promise<T>;
}
