/** Cotas compartidas por todos los clientes paginados (H-05: page ≥ 0, size 1–100). */
export const TAMANO_PAGINA_MAXIMO = 100;

export function paginaSegura(page: number): number {
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 0;
}

export function tamanoSeguro(size: number): number {
  return Number.isFinite(size)
    ? Math.min(TAMANO_PAGINA_MAXIMO, Math.max(1, Math.floor(size)))
    : 10;
}

