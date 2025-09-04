const sessionService = require('./sessionService');
const opportunityFlowService = require('./opportunityFlowService');
const { sendTextMessage } = require('./whatsappService');
const messageTemplates = require('../utils/messageTemplates');

const processMessage = async (from, message) => {
    try {
        console.log(`📱 Procesando mensaje de ${from}: "${message}"`);
        
        // Comandos especiales
        if (message.toLowerCase() === 'reset' || message.toLowerCase() === 'reiniciar') {
            await sessionService.deleteSession(from);
            await sendTextMessage(from, '🔄 Sesión reiniciada. ¡Empecemos de nuevo!');
            message = 'hola'; // Forzar inicio
        }
        
        // Obtener o crear sesión
        let session = await sessionService.getSession(from);
        
        if (!session) {
            console.log(`📱 Nueva sesión para ${from}`);
            session = await sessionService.createSession(from);
        }
        
        // Procesar el flujo
        await opportunityFlowService.processFlow(from, message, session);
        
    } catch (error) {
        console.error('❌ Error en messageProcessor:', error);
        await sendTextMessage(from, messageTemplates.errorGeneral());
    }
};

module.exports = { processMessage };