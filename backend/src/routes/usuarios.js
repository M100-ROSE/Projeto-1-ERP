const express = require('express');
const router = express.Router();
const usuariosController = require('../controllers/usuariosController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, usuariosController.getAllUsers);
router.get('/:id', authMiddleware, usuariosController.getUserById);
router.post('/', authMiddleware, usuariosController.createUser);
router.put('/:id', authMiddleware, usuariosController.updateUser);
router.delete('/:id', authMiddleware, usuariosController.deleteUser);

module.exports = router;