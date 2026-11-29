import { environment } from './environment';

describe('Configuración de producción', () => {
  it('publica el API sobre HTTPS (nunca HTTP claro)', () => {
    expect(environment.production).toBe(true);
    expect(environment.apiBaseUrl).toMatch(/^https:\/\//);
  });

  it('no contiene credenciales ni tokens embebidos en la URL', () => {
    const url = new URL(environment.apiBaseUrl);
    expect(url.username).toBe('');
    expect(url.password).toBe('');
    expect(url.search).toBe('');
  });
});
