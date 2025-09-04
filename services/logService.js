const Log = require('../models/logModel');

const logMessage = async (payload, direction = 'inbound') => {
    try {
        const newLog = new Log({
            direction,
            payload
        });
        await newLog.save();
        console.log('Log guardado en la base de datos.');
    } catch (error) {
        console.error('Error al guardar el log en MongoDB:', error);
    }
};

module.exports = logMessage;