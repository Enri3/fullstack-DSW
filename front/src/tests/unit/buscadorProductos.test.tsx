import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import BuscadorProducto from '../../components/buscadorProductos';
import * as productosService from '../../services/productosService';

vi.mock('../../services/productosService', () => ({
  buscarProducto: vi.fn(),
}));

describe('BuscadorProducto - Unit Tests', () => {
  const mockOnResultados = vi.fn();
  const mockSetLoading = vi.fn();
  const mockOnReset = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('no debe llamar a buscarProducto inmediatamente, sino después del debounce de 400ms', async () => {
    const productosMock = [{ idProd: 1, nombreProd: 'Bombe' }];
    (productosService.buscarProducto as any).mockResolvedValue(productosMock);

    render(
      <BuscadorProducto
        onResultados={mockOnResultados}
        setLoading={mockSetLoading}
        onReset={mockOnReset}
        admin={false}
      />
    );

    const input = screen.getByPlaceholderText('Escribe el nombre del producto...');
    fireEvent.change(input, { target: { value: 'Bombe' } });

    expect(productosService.buscarProducto).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(400);

    expect(productosService.buscarProducto).toHaveBeenCalledWith('Bombe', false);
    expect(mockSetLoading).toHaveBeenCalledWith(true);
    expect(mockOnResultados).toHaveBeenCalledWith(productosMock);
    expect(mockSetLoading).toHaveBeenCalledWith(false);
  });

  it('debe ejecutar onReset cuando el usuario borra el texto de búsqueda', async () => {
    (productosService.buscarProducto as any).mockResolvedValue([]);

    render(
      <BuscadorProducto
        onResultados={mockOnResultados}
        setLoading={mockSetLoading}
        onReset={mockOnReset}
        admin={true}
      />
    );

    const input = screen.getByPlaceholderText('Escribe el nombre del producto...');

    fireEvent.change(input, { target: { value: 'Moon' } });
    await vi.advanceTimersByTimeAsync(400);

    fireEvent.change(input, { target: { value: '   ' } });
    await vi.advanceTimersByTimeAsync(400);

    expect(mockOnReset).toHaveBeenCalled();
  });
});