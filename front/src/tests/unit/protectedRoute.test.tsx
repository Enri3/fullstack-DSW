import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../../components/ProtectedRoute';

describe('ProtectedRoute - Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const renderConRutas = (tipoRequerido?: number) => {
    return render(
      <MemoryRouter initialEntries={['/panel']}>
        <Routes>
          <Route path="/login" element={<div>Página de Login</div>} />
          <Route path="/" element={<div>Inicio Público</div>} />
          <Route
            path="/panel"
            element={
              <ProtectedRoute {...(tipoRequerido !== undefined ? { tipoRequerido } : {})}>
                <div>Contenido Privado</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
  };

  it('debe redirigir a /login cuando no hay token en localStorage', () => {
    renderConRutas();

    expect(screen.getByText('Página de Login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Privado')).not.toBeInTheDocument();
  });

  it('debe redirigir a / cuando el usuario no tiene el tipoRequerido (ej: cliente intentando entrar a admin)', () => {
    localStorage.setItem('token', 'token-cliente');
    localStorage.setItem('cliente', JSON.stringify({ idCli: 5, idTipoCli: 2 }));

    renderConRutas(1);

    expect(screen.getByText('Inicio Público')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Privado')).not.toBeInTheDocument();
  });

  it('debe renderizar los children cuando el token y el rol son válidos', () => {
    localStorage.setItem('token', 'token-admin');
    localStorage.setItem('cliente', JSON.stringify({ idCli: 1, idTipoCli: 1 }));

    renderConRutas(1);

    expect(screen.getByText('Contenido Privado')).toBeInTheDocument();
  });

  it('debe redirigir a /login si el JSON de cliente en localStorage está corrupto', () => {
    localStorage.setItem('token', 'token-valido');
    localStorage.setItem('cliente', '{json_invalido');

    renderConRutas(1);

    expect(screen.getByText('Página de Login')).toBeInTheDocument();
  });
});