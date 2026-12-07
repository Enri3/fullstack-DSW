import { Router } from "express";
import { getNombreTipo, getTiposClientes } from "../controllers/tipo_clientesController";
import { verificarTipoClienteExiste } from "../middleware/tipoClientesMiddleware";

const router = Router();

router.get("/", getTiposClientes);

/**
 * @swagger
 * /tipo_usuarios/obtener/{idTipoCli}:
 *   get:
 *     tags: [TipoClientes]
 *     summary: Obtener nombre del tipo de cliente por ID
 *     security: []
 *     parameters:
 *       - in: path
 *         name: idTipoCli
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Nombre del tipo de cliente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TipoClienteNombreResponse'
 *       404:
 *         description: Tipo de cliente no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.get("/obtener/:idTipoCli", verificarTipoClienteExiste, getNombreTipo);

export default router;