import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Login from '../../pages/login';
import ProtectedRoute from '../../components/ProtectedRoute';
import * as authService from '../../services/authService';
import * as pedidosService from '../../services/pedidosService';

vi.mock('react-google-recaptcha', () => ({
  default: ({ onChange }: { onChange: (val: string | null) => void }) => (
    <button type="button" onClick={() => onChange('token-captcha-valido')}>
      Verificar Captcha
    </button>
  ),
}));

vi.mock('../../services/authService', () => ({
  loginUsuario: vi.fn(),
}));

vi.mock('../../services/pedidosService', () => ({
  hidratarCarritoDesdePedidoEnCarrito: vi.fn(),
}));

describe('Flujo E2E - Autenticación y Redirección por Rol', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  const renderAppLogin = () =>
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/clienteIngresado"
            element={
              <ProtectedRoute>
                <div>Panel Cliente Activo</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute tipoRequerido={1}>
                <div>Panel Administrador Activo</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

  it('debe bloquear el envío si no se completa el captcha', async () => {
    const user = userEvent.setup();
    renderAppLogin();

    await user.type(screen.getByPlaceholderText('Correo electrónico'), 'cliente@vivelas.com');
    await user.type(screen.getByPlaceholderText('Contraseña'), 'clave123');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Por favor completa el captcha.')).toBeInTheDocument();
    expect(authService.loginUsuario).not.toHaveBeenCalled();
  });

  it('debe iniciar sesión como cliente común, hidratar carrito y navegar a /clienteIngresado', async () => {
    const user = userEvent.setup();
    (authService.loginUsuario as any).mockResolvedValue({
      token: 'jwt-cliente-valid',
      cliente: {
        idCli: 10,
        nombreCli: 'Cliente Prueba',
        emailCli: 'cliente@vivelas.com',
        idTipoCli: 2,
      },
    });
    (pedidosService.hidratarCarritoDesdePedidoEnCarrito as any).mockResolvedValue(undefined);

    renderAppLogin();

    await user.type(screen.getByPlaceholderText('Correo electrónico'), 'cliente@vivelas.com');
    await user.type(screen.getByPlaceholderText('Contraseña'), 'clave123');
    await user.click(screen.getByRole('button', { name: 'Verificar Captcha' }));
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByText('Panel Cliente Activo')).toBeInTheDocument();
    });

    expect(localStorage.getItem('token')).toBe('jwt-cliente-valid');
    expect(pedidosService.hidratarCarritoDesdePedidoEnCarrito).toHaveBeenCalledWith(10);
  });

  it('debe iniciar sesión como administrador (idTipoCli = 1) y navegar a /admin', async () => {
    const user = userEvent.setup();
    (authService.loginUsuario as any).mockResolvedValue({
      token: 'jwt-admin-valid',
      cliente: {
        idCli: 1,
        nombreCli: 'Admin Prueba',
        emailCli: 'admin@vivelas.com',
        idTipoCli: 1,
      },
    });
    (pedidosService.hidratarCarritoDesdePedidoEnCarrito as any).mockResolvedValue(undefined);

    renderAppLogin();

    await user.type(screen.getByPlaceholderText('Correo electrónico'), 'admin@vivelas.com');
    await user.type(screen.getByPlaceholderText('Contraseña'), 'admin123');
    await user.click(screen.getByRole('button', { name: 'Verificar Captcha' }));
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByText('Panel Administrador Activo')).toBeInTheDocument();
    });
  });
});