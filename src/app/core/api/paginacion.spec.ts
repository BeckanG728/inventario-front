import { paginaSegura, tamanoSeguro, TAMANO_PAGINA_MAXIMO } from './paginacion';

describe('Cotas de paginación', () => {
  it('acepta páginas válidas y corrige negativas/NaN', () => {
    expect(paginaSegura(3)).toBe(3);
    expect(paginaSegura(-2)).toBe(0);
    expect(paginaSegura(Number.NaN)).toBe(0);
  });

  it('limita size al rango 1–100', () => {
    expect(tamanoSeguro(20)).toBe(20);
    expect(tamanoSeguro(0)).toBe(1);
    expect(tamanoSeguro(500)).toBe(TAMANO_PAGINA_MAXIMO);
    expect(tamanoSeguro(Number.NaN)).toBe(10);
  });
});
