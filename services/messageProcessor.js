const { sendTextMessage } = require('./whatsappService');
const netsuiteService = require('./netsuiteService');

// Un objeto simple para manejar el estado de la conversación (sesión)
// En una aplicación real, esto debería estar en una base de datos como Redis o MongoDB
const userSessions = {}; 

const processMessage = async (from, message) => {
    // Lógica de menú y sesión
    const lowerCaseMessage = message.toLowerCase();

    // Si no hay sesión, es el primer mensaje
    if (!userSessions[from]) {
        userSessions[from] = { state: 'inicio' };
        await sendTextMessage(from, '¡Hola! Bienvenido a nuestra empresa. ¿En qué te puedo ayudar?\n1. Crear un prospecto\n2. Cotizar un producto\n3. Crear un caso de soporte');
        return;
    }
    
    // Lógica del menú principal
    if (userSessions[from].state === 'inicio') {
        switch (lowerCaseMessage) {
            case '1':
                userSessions[from].state = 'creando_prospecto_nombre';
                await sendTextMessage(from, 'Excelente. Por favor, dime tu nombre completo.');
                break;
            case '2':
                // Lógica para cotizaciones
                await sendTextMessage(from, 'Función de cotización en desarrollo.');
                userSessions[from].state = 'inicio'; // Reset
                break;
            case '3':
                // Lógica para soporte
                await sendTextMessage(from, 'Función de soporte en desarrollo.');
                userSessions[from].state = 'inicio'; // Reset
                break;
            default:
                await sendTextMessage(from, 'Opción no válida. Por favor, elige una de las opciones.');
                break;
        }
        return;
    }
    
    // Flujo de creación de prospecto
    if (userSessions[from].state === 'creando_prospecto_nombre') {
        // Aquí guardamos el nombre y pedimos el siguiente dato (implícito: el teléfono ya lo tenemos)
        userSessions[from].nombre = message;
        
        // Preparar datos para NetSuite
        const prospectData = {
            nombre: userSessions[from].nombre,
            telefono: from,
            intencion: 'Interesado desde WhatsApp' // O podrías preguntar
        };

        try {
            // Llamar al servicio de NetSuite
            const netsuiteResponse = await netsuiteService.createProspect(prospectData);
            
            // Responder al usuario
            await sendTextMessage(from, `¡Gracias ${prospectData.nombre}! Hemos creado tu registro de prospecto en nuestro sistema. ID: ${netsuiteResponse.prospectId}`);

        } catch (error) {
            await sendTextMessage(from, 'Hubo un error al crear tu registro. Por favor, intenta más tarde.');
            console.error('Error en NetSuite:', error);
        }
        
        // Limpiar la sesión
        delete userSessions[from];
    }
};

module.exports = { processMessage };