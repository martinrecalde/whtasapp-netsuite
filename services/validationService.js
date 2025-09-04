const validator = require('validator');

class ValidationService {
    
    validateEmail(email) {
        return validator.isEmail(email);
    }
    
    validatePhone(phone) {
        // Formato para Argentina, ajustar según tu país
        const phoneRegex = /^(\+?54)?9?[1-9]\d{9,11}$/;
        return phoneRegex.test(phone.replace(/\s/g, ''));
    }
    
    validateNombre(nombre) {
        // Al menos 2 palabras (nombre y apellido)
        const palabras = nombre.trim().split(' ');
        return palabras.length >= 2 && palabras.every(p => p.length >= 2);
    }
    
    parsePresupuesto(text) {
        // Limpiar el texto
        const cleanText = text.toLowerCase().replace(/\$/g, '').replace(/\./g, '').replace(/,/g, '.');
        
        // Detectar rangos como "10000-50000" o "entre 10k y 50k"
        const rangeMatch = cleanText.match(/(\d+\.?\d*)\s*(?:k|mil|m|millones)?\s*(?:[-a]|hasta)\s*(\d+\.?\d*)\s*(?:k|mil|m|millones)?/i);
        
        if (rangeMatch) {
            let min = this.parseAmount(rangeMatch[1], cleanText);
            let max = this.parseAmount(rangeMatch[2], cleanText);
            return { 
                min, 
                max, 
                texto: text,
                valido: true 
            };
        }
        
        // Detectar "menos de X" o "hasta X"
        const maxMatch = cleanText.match(/(?:menos de|hasta|máximo|max)\s*(\d+\.?\d*)\s*(?:k|mil|m|millones)?/i);
        if (maxMatch) {
            const max = this.parseAmount(maxMatch[1], cleanText);
            return { 
                min: 0, 
                max, 
                texto: text,
                valido: true 
            };
        }
        
        // Detectar "más de X" o "desde X"
        const minMatch = cleanText.match(/(?:más de|desde|mínimo|min)\s*(\d+\.?\d*)\s*(?:k|mil|m|millones)?/i);
        if (minMatch) {
            const min = this.parseAmount(minMatch[1], cleanText);
            return { 
                min, 
                max: min * 3, // Asumimos hasta 3x más
                texto: text,
                valido: true 
            };
        }
        
        // Valor único
        const singleMatch = cleanText.match(/(\d+\.?\d*)\s*(?:k|mil|m|millones)?/i);
        if (singleMatch) {
            const amount = this.parseAmount(singleMatch[1], cleanText);
            return { 
                min: amount * 0.8, 
                max: amount * 1.2, // ±20% de margen
                texto: text,
                valido: true 
            };
        }
        
        return { 
            min: 0, 
            max: 0, 
            texto: text,
            valido: false 
        };
    }
    
    parseAmount(value, fullText) {
        let num = parseFloat(value);
        
        // Detectar multiplicadores
        if (fullText.includes('k') || fullText.includes('mil')) {
            num *= 1000;
        } else if (fullText.includes('m') || fullText.includes('millon')) {
            num *= 1000000;
        }
        
        return Math.round(num);
    }
    
    detectUrgencia(text) {
        const urgencyMap = {
            'inmediata': ['ya', 'ahora', 'urgente', 'inmediata', 'hoy', 'esta semana'],
            '1_mes': ['mes', 'semanas', '30 días', 'pronto'],
            '3_meses': ['trimestre', '3 meses', 'tres meses', '90 días'],
            '6_meses': ['semestre', '6 meses', 'seis meses', 'mitad de año'],
            'explorando': ['explorando', 'viendo', 'investigando', 'sin apuro', 'no hay apuro']
        };
        
        const lowerText = text.toLowerCase();
        
        for (const [urgencia, keywords] of Object.entries(urgencyMap)) {
            if (keywords.some(keyword => lowerText.includes(keyword))) {
                return urgencia;
            }
        }
        
        return 'explorando';
    }
    
    sanitizeText(text) {
        if (!text) return '';
        // Eliminar caracteres peligrosos pero mantener acentos y ñ
        return text
            .trim()
            .replace(/<[^>]*>/g, '') // Eliminar HTML
            .replace(/[<>\"\']/g, '') // Eliminar caracteres peligrosos
            .substring(0, 500); // Limitar longitud
    }
    
    isValidOption(option, validOptions) {
        const normalized = option.toLowerCase().trim();
        return validOptions.some(valid => 
            normalized === valid.toLowerCase() || 
            normalized === valid.toString()
        );
    }
}

module.exports = new ValidationService();