const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
    timestamp: {
        type: Date,
        default: Date.now
    },
    direction: {
        type: String, // 'inbound' o 'outbound'
        required: true
    },
    payload: {
        type: Object, // Guardaremos el objeto JSON completo
        required: true
    }
});

const Log = mongoose.model('Log', logSchema);

module.exports = Log;