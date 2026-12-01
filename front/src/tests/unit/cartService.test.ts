import { describe, it, expect, beforeEach } from 'vitest';
import {
  agregarAlCarrito,
  restarAlCarrito,
  obtenerProductosCarrito,
  obtenerCantidadCarrito,
  reiniciarCarrito,
  type Producto,
} from '../../services/cartService';

describe('cartService - Unit Tests', () => {
  const velaBombe: Producto = {
    idProd: 1,
    nombreProd: 'Bombe',
    precioProd: 12000,
    stock: 10,
  };

  const velaMoon: Producto = {
    idProd: 2,
    nombreProd: 'Moon',
    precioProd: 9500,
    stock: 5,
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('debe agregar un producto nuevo al carrito con cantidad 1', () => {
    const cantidad = agregarAlCarrito(velaBombe);
    const items = obtenerProductosCarrito();

    expect(cantidad).toBe(1);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ idProd: 1, nombreProd: 'Bombe', cantidad: 1 });
  });

  it('debe incrementar la cantidad si el producto ya estaba en el carrito', () => {
    agregarAlCarrito(velaBombe);
    const nuevaCantidad = agregarAlCarrito(velaBombe);
    const items = obtenerProductosCarrito();

    expect(nuevaCantidad).toBe(2);
    expect(items).toHaveLength(1);
    expect(obtenerCantidadCarrito()).toBe(2);
  });

  it('debe calcular correctamente el total de unidades entre distintos productos', () => {
    agregarAlCarrito(velaBombe);
    agregarAlCarrito(velaBombe);
    agregarAlCarrito(velaMoon);

    expect(obtenerCantidadCarrito()).toBe(3);
  });

  it('debe restar 1 unidad y eliminar el producto si su cantidad llega a 0', () => {
    agregarAlCarrito(velaBombe);
    agregarAlCarrito(velaBombe);

    restarAlCarrito(velaBombe);
    expect(obtenerCantidadCarrito()).toBe(1);

    restarAlCarrito(velaBombe);
    expect(obtenerProductosCarrito()).toHaveLength(0);
    expect(obtenerCantidadCarrito()).toBe(0);
  });

  it('reiniciarCarrito debe vaciar completamente el localStorage', () => {
    agregarAlCarrito(velaBombe);
    agregarAlCarrito(velaMoon);

    reiniciarCarrito();

    expect(obtenerProductosCarrito()).toEqual([]);
    expect(obtenerCantidadCarrito()).toBe(0);
  });
});