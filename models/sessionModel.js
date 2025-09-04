const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    phoneNumber: {
        type: String,
        required: true,
        unique: true,
        index: true  // Importante para búsquedas rápidas
    },
    currentState: {
        type: String,
        required: true,
        default: 'bienvenida'
    },
    data: {
        // Datos del cliente
        nombre: String,
        apellido: String,
        email: String,
        empresa: String,
        cargo: String,
        
        // Datos de la oportunidad
        tipoProducto: String,
        presupuesto: {
            min: Number,
            max: Number,
            texto: String  // Guarda el texto original
        },
        urgencia: String,
        necesidades: String,
        
        // Metadata
        inicioConversacion: {
            type: Date,
            default: Date.now
        },
        ultimaInteraccion: {
            type: Date,
            default: Date.now
        },
        numeroInteracciones: { 
            type: Number, 
            default: 0 
        },
        
        // Para el flujo
        esperandoRespuesta: Boolean,
        ultimaPregunta: String
    },
    
    // Esto hace que MongoDB elimine automáticamente las sesiones viejas
    expiresAt: {
        type: Date,
        default: Date.now,
        expires: 1800  // 30 minutos en segundos
    }
});

// Crear índice para auto-eliminación
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Método para actualizar la sesión
sessionSchema.methods.touch = function() {
    this.data.ultimaInteraccion = new Date();
    this.data.numeroInteracciones += 1;
    this.expiresAt = new Date(Date.now() + 30 * 60 * 1000); // Resetear timeout
    return this.save();
};

module.exports = mongoose.model('Session', sessionSchema);