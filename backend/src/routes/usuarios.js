const express = require('express');
const router = express.Router();
const usuariosController = require('../controllers/usuariosController');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

// Gerenciamento de usuários e papéis é exclusivo de administradores.
router.use(authMiddleware, requireRole('admin'));

router.get('/', usuariosController.getAllUsers);
router.get('/:id', usuariosController.getUserById);
router.post('/', usuariosController.createUser);
router.put('/:id', usuariosController.updateUser);
router.delete('/:id', usuariosController.deleteUser);

module.exports = router;
