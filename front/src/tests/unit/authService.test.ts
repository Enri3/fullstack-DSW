import {
  loginUsuario,
  getAllClientes,
  deleteMultipleClientes,
  cambiarPassword,
} from '../../services/authService';

describe('authService - Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loginUsuario debe hacer POST y devolver los datos cuando la respuesta es ok', async () => {
    const mockRespuesta = { token: 'jwt-123', cliente: { idCli: 1, nombreCli: 'Cliente' } };
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(mockRespuesta),
    } as any);

    const resultado = await loginUsuario({
      email: 'cliente@vivelas.com',
      password: '123',
      captcha: 'ok',
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({ method: 'POST' })
    );
    expect(resultado).toEqual(mockRespuesta);
  });

  it('loginUsuario debe lanzar un Error con el mensaje del servidor si response.ok es false', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({ message: 'La contraseña ingresada es incorrecta' }),
    } as any);

    await expect(
      loginUsuario({ email: 'cliente@vivelas.com', password: 'mal', captcha: 'ok' })
    ).rejects.toThrow('La contraseña ingresada es incorrecta');
  });

  it('getAllClientes debe enviar el token Bearer y devolver array vacío si falla', async () => {
    localStorage.setItem('token', 'token-admin');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
    } as any);

    const clientes = await getAllClientes();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/getAllClientes'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer token-admin',
        }),
      })
    );
    expect(clientes).toEqual([]);
  });

  it('deleteMultipleClientes debe hacer DELETE enviando los IDs en el body', async () => {
    localStorage.setItem('token', 'token-admin');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ message: 'Se eliminaron 2 clientes correctamente.' }),
    } as any);

    const res = await deleteMultipleClientes([4, 7]);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/eliminar-multiple'),
      expect.objectContaining({
        method: 'DELETE',
        body: JSON.stringify({ ids: [4, 7] }),
      })
    );
    expect(res.message).toContain('2 clientes');
  });

  it('cambiarPassword debe hacer PUT y propagar errores si la contraseña anterior es incorrecta', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({ message: 'Contraseña actual incorrecta' }),
    } as any);

    await expect(cambiarPassword(1, 'vieja', 'nueva')).rejects.toThrow(
      'Contraseña actual incorrecta'
    );
  });
});