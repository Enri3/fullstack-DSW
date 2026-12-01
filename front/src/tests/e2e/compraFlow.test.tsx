import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DisplayProductos_C from '../../pages/productos_cliente';
import MostrarCarrito from '../../pages/carrito';
import ProtectedRoute from '../../components/ProtectedRoute';
import * as productosService from '../../services/productosService';
import * as pedidosService from '../../services/pedidosService';

vi.mock('../../services/productosService', () => ({
  getProductosEnAlta: vi.fn(),
  buscarProducto: vi.fn(),
  getProductoById: vi.fn(),
}));

vi.mock('../../services/pedidosService', () => ({
  agregarProductoEnCarrito: vi.fn(),
  hidratarCarritoDesdePedidoEnCarrito: vi.fn(),
  getPedidoEnCarritoByCliente: vi.fn(),
  actualizarCantidadProductoEnPedido: vi.fn(),
  reiniciarPedidoEnCarrito: vi.fn(),
}));

describe('Flujo E2E - Catálogo, Carrito y Paso a Forma de Entrega', () => {
  const catalogoMock = [
    {
      idProd: 1,
      nombreProd: 'Bombe',
      precioProd: 12000,
      precioFinalProd: 10000,
      medida: '200',
      stock: 8,
      urlImg: 'bombe.jpg',
    },
    {
      idProd: 2,
      nombreProd: 'Moon',
      precioProd: 9500,
      medida: '150',
      stock: 5,
      urlImg: 'moon.jpg',
    },
  ];

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    localStorage.setItem('token', 'token-cliente-prueba');
    localStorage.setItem(
      'cliente',
      JSON.stringify({ idCli: 10, nombreCli: 'Cliente Prueba', idTipoCli: 2 })
    );

    (productosService.getProductosEnAlta as any).mockResolvedValue(catalogoMock);
    (productosService.getProductoById as any).mockResolvedValue(catalogoMock[0]);
    (pedidosService.agregarProductoEnCarrito as any).mockResolvedValue({ ok: true });
    (pedidosService.hidratarCarritoDesdePedidoEnCarrito as any).mockResolvedValue(undefined);
    (pedidosService.getPedidoEnCarritoByCliente as any).mockResolvedValue({ idPedido: 55 });
    (pedidosService.actualizarCantidadProductoEnPedido as any).mockResolvedValue({ ok: true });
  });

  it('debe permitir agregar Bombe desde el catálogo, ajustar cantidad en /carrito y avanzar a /formaDeEntrega', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/productosCliente']}>
        <Routes>
          <Route path="/productosCliente" element={<DisplayProductos_C />} />
          <Route
            path="/carrito"
            element={
              <ProtectedRoute>
                <MostrarCarrito />
              </ProtectedRoute>
            }
          />
          <Route
            path="/formaDeEntrega"
            element={
              <ProtectedRoute>
                <div>Pantalla Forma de Entrega</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Bombe - 200 grs/i)).toBeInTheDocument();
    expect(screen.getByText(/Moon - 150 grs/i)).toBeInTheDocument();

    const botonesAgregar = screen.getAllByRole('button', { name: 'Agregar al carrito' });
    await user.click(botonesAgregar[0]!);

    expect(await screen.findByText('Bombe agregado al carrito')).toBeInTheDocument();
    expect(pedidosService.agregarProductoEnCarrito).toHaveBeenCalledWith(10, 1, 1);

    const enlaceCarrito = document.querySelector('a[href="/carrito"]') as HTMLElement;
    await user.click(enlaceCarrito);

    expect(await screen.findByText('Bombe')).toBeInTheDocument();
    expect(document.getElementById('cantidad')?.textContent).toBe('1');
    expect(document.getElementById('precio')?.textContent).toBe('10000.00');

    const botonSumar = screen.getByRole('button', { name: '+' });
    await user.click(botonSumar);

    await waitFor(() => {
      expect(document.getElementById('cantidad')?.textContent).toBe('2');
      expect(document.getElementById('precio')?.textContent).toBe('20000.00');
    });

    await user.click(screen.getByRole('button', { name: 'Comprar' }));

    expect(await screen.findByText('Pantalla Forma de Entrega')).toBeInTheDocument();
  });
});