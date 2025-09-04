const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema({
    // Información del Lead
    phoneNumber: {
        type: String,
        required: true
    },
    leadInfo: {
        nombre: String,
        apellido: String,
        nombreCompleto: String,
        email: String,
        empresa: String,
        cargo: String
    },
    
    // Información de la Oportunidad
    opportunityDetails: {
        tipoProducto: String,
        presupuesto: {
            min: Number,
            max: Number,
            moneda: { 
                type: String, 
                default: 'ARS' 
            },
            textoOriginal: String
        },
        urgencia: {
            type: String,
            enum: ['inmediata', '1_mes', '3_meses', '6_meses', 'explorando']
        },
        necesidades: String,
        competidores: [String],
        probabilidad: {
            type: Number,
            min: 0,
            max: 100
        }
    },
    
    // Scoring automático
    leadScore: {
        type: Number,
        default: 0
    },
    scoreDetails: {
        presupuestoScore: Number,
        urgenciaScore: Number,
        completitudScore: Number,
        interaccionScore: Number
    },
    
    // Estado y tracking
    status: {
        type: String,
        enum: ['nueva', 'calificada', 'enviada_netsuite', 'error', 'descartada'],
        default: 'nueva'
    },
    
    // IDs de NetSuite
    netsuiteLeadId: String,
    netsuiteOpportunityId: String,
    
    // Número de referencia único
    referenceNumber: {
        type: String,
        unique: true
    },
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    
    // Log de conversación
    conversationLog: [{
        timestamp: Date,
        message: String,
        from: String,
        type: String // 'user' o 'bot'
    }],
    
    // Métricas
    metrics: {
        tiempoCompletado: Number, // en segundos
        mensajesIntercambiados: Number,
        abandonos: Number
    }
});

// Generar número de referencia antes de guardar
opportunitySchema.pre('save', async function(next) {
    if (!this.referenceNumber) {
        const count = await mongoose.model('Opportunity').countDocuments();
        const year = new Date().getFullYear().toString().slice(-2);
        this.referenceNumber = `OPP${year}${(count + 1).toString().padStart(5, '0')}`;
    }
    next();
});

// Método para calcular el lead score
opportunitySchema.methods.calculateScore = function() {
    let score = 0;
    let details = {};
    
    // Score por presupuesto (0-30 puntos)
    if (this.opportunityDetails.presupuesto.max > 100000) {
        details.presupuestoScore = 30;
    } else if (this.opportunityDetails.presupuesto.max > 50000) {
        details.presupuestoScore = 20;
    } else if (this.opportunityDetails.presupuesto.max > 10000) {
        details.presupuestoScore = 10;
    } else {
        details.presupuestoScore = 5;
    }
    score += details.presupuestoScore;
    
    // Score por urgencia (0-30 puntos)
    const urgencyScores = {
        'inmediata': 30,
        '1_mes': 25,
        '3_meses': 15,
        '6_meses': 10,
        'explorando': 5
    };
    details.urgenciaScore = urgencyScores[this.opportunityDetails.urgencia] || 0;
    score += details.urgenciaScore;
    
    // Score por información completa (0-30 puntos)
    details.completitudScore = 0;
    if (this.leadInfo.email) details.completitudScore += 10;
    if (this.leadInfo.empresa && this.leadInfo.empresa !== 'Particular') details.completitudScore += 10;
    if (this.opportunityDetails.necesidades && this.opportunityDetails.necesidades.length > 50) details.completitudScore += 10;
    score += details.completitudScore;
    
    // Score por interacción (0-10 puntos)
    if (this.metrics && this.metrics.mensajesIntercambiados > 10) {
        details.interaccionScore = 10;
    } else if (this.metrics && this.metrics.mensajesIntercambiados > 5) {
        details.interaccionScore = 5;
    } else {
        details.interaccionScore = 0;
    }
    score += details.interaccionScore;
    
    this.leadScore = Math.min(score, 100);
    this.scoreDetails = details;
    
    // Calificar automáticamente si el score es alto
    if (this.leadScore >= 70) {
        this.status = 'calificada';
        this.opportunityDetails.probabilidad = 75;
    } else if (this.leadScore >= 40) {
        this.opportunityDetails.probabilidad = 50;
    } else {
        this.opportunityDetails.probabilidad = 25;
    }
    
    return this.leadScore;
};

module.exports = mongoose.model('Opportunity', opportunitySchema);