const express = require('express');
const router = express.Router();
const whatsappController = require('../controllers/whatsappController');

// Ruta para la verificación del Webhook de Meta (GET)
router.get('/', whatsappController.verifyWebhook);

// Ruta para recibir los mensajes de WhatsApp (POST)
router.post('/', whatsappController.receiveMessage);

module.exports = router;