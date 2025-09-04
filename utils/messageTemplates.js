const businessHoursService = require('../services/businessHoursService');

const messageTemplates = {
    errorGeneral() {
        return `❌ Lo siento, ha ocurrido un error inesperado.\n\n` +
            `Por favor, intenta nuevamente o contacta a soporte:\n` +
            `📧 soporte@${process.env.BUSINESS_NAME.toLowerCase().replace(/\s/g, '')}.com\n\n` +
            `Escribe *MENU* para volver al inicio.`;
    },
    
    sesionExpirada() {
        return `⏰ Tu sesión ha expirado por inactividad.\n\n` +
            `Por favor, escribe *HOLA* para comenzar nuevamente.`;
    },
    
    despedida() {
        const periodo = businessHoursService.getCurrentTime().hour() < 12 ? 'día' : 
                       businessHoursService.getCurrentTime().hour() < 19 ? 'tarde' : 'noche';
        
        return `¡Gracias por contactarnos! 🙏\n\n` +
            `Si necesitas algo más, no dudes en escribirnos.\n\n` +
            `¡Que tengas un excelente ${periodo}! 😊`;
    }
};

module.exports = messageTemplates;