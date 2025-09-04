const Session = require('../models/sessionModel');

class SessionService {
    constructor() {
        this.sessionTimeout = parseInt(process.env.SESSION_TIMEOUT_MINUTES) * 60 * 1000 || 1800000; // 30 min default
    }

    async getSession(phoneNumber) {
        try {
            const session = await Session.findOne({ phoneNumber });
            
            if (session) {
                // Actualizar última interacción
                await session.touch();
                return session;
            }
            
            return null;
        } catch (error) {
            console.error('Error obteniendo sesión:', error);
            return null;
        }
    }

    async createSession(phoneNumber) {
        try {
            // Eliminar sesión anterior si existe
            await Session.deleteOne({ phoneNumber });
            
            // Crear nueva sesión
            const newSession = new Session({
                phoneNumber,
                currentState: 'bienvenida',
                data: {
                    inicioConversacion: new Date(),
                    ultimaInteraccion: new Date(),
                    numeroInteracciones: 0
                }
            });
            
            await newSession.save();
            console.log(`✅ Nueva sesión creada para ${phoneNumber}`);
            return newSession;
            
        } catch (error) {
            console.error('Error creando sesión:', error);
            return null;
        }
    }

    async updateSession(phoneNumber, updates) {
        try {
            const session = await Session.findOneAndUpdate(
                { phoneNumber },
                { 
                    $set: updates,
                    $inc: { 'data.numeroInteracciones': 1 },
                    expiresAt: new Date(Date.now() + this.sessionTimeout)
                },
                { new: true }
            );
            
            return session;
        } catch (error) {
            console.error('Error actualizando sesión:', error);
            return null;
        }
    }

    async deleteSession(phoneNumber) {
        try {
            await Session.deleteOne({ phoneNumber });
            console.log(`🗑️ Sesión eliminada para ${phoneNumber}`);
            return true;
        } catch (error) {
            console.error('Error eliminando sesión:', error);
            return false;
        }
    }

    // Método para limpiar sesiones expiradas manualmente (opcional)
    async cleanExpiredSessions() {
        try {
            const result = await Session.deleteMany({
                expiresAt: { $lt: new Date() }
            });
            console.log(`🧹 ${result.deletedCount} sesiones expiradas eliminadas`);
            return result.deletedCount;
        } catch (error) {
            console.error('Error limpiando sesiones:', error);
            return 0;
        }
    }

    // Obtener estadísticas de sesiones
    async getSessionStats() {
        try {
            const total = await Session.countDocuments();
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            const todayCount = await Session.countDocuments({
                'data.inicioConversacion': { $gte: today }
            });
            
            return {
                total,
                today: todayCount
            };
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            return { total: 0, today: 0 };
        }
    }
}

module.exports = new SessionService();