import { Router } from "express";
import { buscarClienteFiltro, getAllClientes, registrarCliente, loginCliente, editarCliente, eliminarClientes, cambiarPassword, cambiarTipoClientes, darDeAltaClientes } from "../controllers/authController";
import { verificarToken } from "../middleware/authMiddleware";
import { verificarAdmin } from "../middleware/adminMiddleware";
import { validarRegistro, validarLogin, validarCambioPassword, validarCambioTipo, verificarCaptcha, verificarEmailDisponible, verificarClienteExiste, verificarPasswordActual } from "../middleware/clientesMiddleware";
import { validarArrayNoVacio } from "../middleware/comunesMiddleware";

const router = Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registrar un nuevo cliente
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRegisterRequest'
 *     responses:
 *       201:
 *         description: Cliente registrado con exito
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Error de validacion o captcha invalido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Error interno del servidor
 */
router.post("/register", validarRegistro, verificarCaptcha, verificarEmailDisponible, registrarCliente);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Iniciar sesion de cliente
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthLoginRequest'
 *     responses:
 *       200:
 *         description: Login exitoso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthLoginResponse'
 *       400:
 *         description: Credenciales invalidas o captcha invalido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Error interno del servidor
 */
router.post("/login", validarLogin, verificarCaptcha, loginCliente);

/**
 * @swagger
 * /auth/getAllClientes:
 *   get:
 *     tags: [Auth]
 *     summary: Obtener listado de clientes (excepto admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Listado de clientes
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ClientePublic'
 *       401:
 *         description: Token invalido o ausente
 *       403:
 *         description: Solo administradores
 *       500:
 *         description: Error interno del servidor
 */
router.get("/getAllClientes", verificarToken, verificarAdmin, getAllClientes);

/**
 * @swagger
 * /auth/edit:
 *   put:
 *     tags: [Auth]
 *     summary: Editar los datos del cliente logueado (el id se toma del token)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthEditarClienteRequest'
 *     responses:
 *       200:
 *         description: Cliente actualizado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Datos incompletos
 *       404:
 *         description: Cliente no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.put("/edit", verificarToken, verificarClienteExiste, editarCliente);

/**
 * @swagger
 * /auth/eliminar-multiple:
 *   delete:
 *     tags: [Auth]
 *     summary: Dar de baja (borrado lógico) múltiples clientes por ID
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthEliminarMultipleRequest'
 *     responses:
 *       200:
 *         description: Clientes dados de baja correctamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Body invalido
 *       403:
 *         description: Solo administradores
 *       500:
 *         description: Error interno del servidor
 */
router.delete( "/eliminar-multiple", verificarToken, verificarAdmin, validarArrayNoVacio("ids", "Debe enviar un array de IDs válido"), eliminarClientes);

/**
 * @swagger
 * /auth/dar-de-alta-multiple:
 *   put:
 *     tags: [Auth]
 *     summary: Dar de alta múltiples clientes por ID
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthDarDeAltaMultipleRequest'
 *     responses:
 *       200:
 *         description: Clientes dados de alta correctamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Body invalido
 *       403:
 *         description: Solo administradores
 *       500:
 *         description: Error interno del servidor
 */
router.put("/dar-de-alta-multiple", verificarToken, verificarAdmin, validarArrayNoVacio("ids", "Debe enviar un array de IDs válido"), darDeAltaClientes);
router.put("/cambiar-tipo-multiple", verificarToken, verificarAdmin, validarCambioTipo, cambiarTipoClientes);

/**
 * @swagger
 * /auth/cambiar-password:
 *   put:
 *     tags: [Auth]
 *     summary: Cambiar password del cliente logueado (el id se toma del token)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthCambiarPasswordRequest'
 *     responses:
 *       200:
 *         description: Password actualizada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Datos invalidos o password anterior incorrecta
 *       404:
 *         description: Cliente no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.put("/cambiar-password", verificarToken, validarCambioPassword, verificarClienteExiste, verificarPasswordActual, cambiarPassword);

/**
 * @swagger
 * /auth/buscarClienteFiltro:
 *   post:
 *     tags: [Auth]
 *     summary: Buscar clientes por criterio de nombre o email
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthBuscarClienteRequest'
 *     responses:
 *       200:
 *         description: Listado de clientes filtrados
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ClientePublic'
 *       403:
 *         description: Solo administradores
 *       500:
 *         description: Error interno del servidor
 */
router.post("/buscarClienteFiltro", verificarToken, verificarAdmin, buscarClienteFiltro);

export default router;