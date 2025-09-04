const moment = require('moment-timezone');

class BusinessHoursService {
    constructor() {
        this.timezone = process.env.TIMEZONE || 'America/Argentina/Buenos_Aires';
        this.startHour = parseInt(process.env.BUSINESS_HOURS_START) || 9;
        this.endHour = parseInt(process.env.BUSINESS_HOURS_END) || 18;
    }
    
    isBusinessHours() {
        const now = moment().tz(this.timezone);
        const dayOfWeek = now.day();
        const hour = now.hour();
        
        // 0 = Domingo, 6 = Sábado
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            return false; // Fin de semana
        }
        
        return hour >= this.startHour && hour < this.endHour;
    }
    
    getNextBusinessDay() {
        let nextDay = moment().tz(this.timezone).add(1, 'day');
        
        // Saltar fines de semana
        while (nextDay.day() === 0 || nextDay.day() === 6) {
            nextDay.add(1, 'day');
        }
        
        // Configurar la hora de apertura
        nextDay.hour(this.startHour).minute(0).second(0);
        
        return nextDay.format('dddd DD [de] MMMM [a las] HH:mm [hs]');
    }
    
    getCurrentTime() {
        return moment().tz(this.timezone);
    }
    
    getGreeting() {
        const hour = this.getCurrentTime().hour();
        
        if (hour >= 5 && hour < 12) {
            return 'Buenos días';
        } else if (hour >= 12 && hour < 19) {
            return 'Buenas tardes';
        } else {
            return 'Buenas noches';
        }
    }
    
    formatBusinessHours() {
        return `Lunes a Viernes de ${this.startHour}:00 a ${this.endHour}:00 hs`;
    }
}

module.exports = new BusinessHoursService();