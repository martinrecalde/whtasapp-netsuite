const Session = require('../models/sessionModel');
const Opportunity = require('../models/opportunityModel');
const sessionService = require('./sessionService');
const validationService = require('./validationService');
const businessHoursService = require('./businessHoursService');
const { sendTextMessage } = require('./whatsappService');
const messageTemplates = require('../utils/messageTemplates');
const netsuiteService = require('./netsuiteService');

class OpportunityFlowService {
    
    async processFlow(from, message, session) {
        try {
            const state = session.currentState;
            console.log(`📱 Estado actual para ${from}: ${state}`);
            
            // Guardar mensaje en el log
            if (!session.data.conversationLog) {
                session.data.conversationLog = [];
            }
            session.data.conversationLog.push({
                timestamp: new Date(),
                message: message,
                from: 'user'
            });
            
            // Procesar según el estado
            switch(state) {
                case 'bienvenida':
                    await this.handleBienvenida(from, session);
                    break;
                    
                case 'menu_principal':
                    await this.handleMenuPrincipal(from, message, session);
                    break;
                    
                case 'captura_nombre':
                    await this.handleNombre(from, message, session);
                    break;
                    
                case 'captura_email':
                    await this.handleEmail(from, message, session);
                    break;
                    
                case 'captura_empresa':
                    await this.handleEmpresa(from, message, session);
                    break;
                    
                case 'seleccion_producto':
                    await this.handleProducto(from, message, session);
                    break;
                    
                case 'captura_necesidades':
                    await this.handleNecesidades(from, message, session);
                    break;
                    
                case 'captura_presupuesto':
                    await this.handlePresupuesto(from, message, session);
                    break;
                    
                case 'captura_urgencia':
                    await this.handleUrgencia(from, message, session);
                    break;
                    
                case 'confirmacion':
                    await this.handleConfirmacion(from, message, session);
                    break;
                    
                case 'edicion':
                    await this.handleEdicion(from, message, session);
                    break;
                    
                case 'completado':
                    await this.handleCompletado(from, message, session);
                    break;
                    
                default:
                    // Estado desconocido, reiniciar
                    await sessionService.deleteSession(from);
                    const newSession = await sessionService.createSession(from);
                    await this.handleBienvenida(from, newSession);
            }
            
        } catch (error) {
            console.error(`❌ Error en processFlow: ${error.message}`);
            await sendTextMessage(from, messageTemplates.errorGeneral());
        }
    }
    
    async handleBienvenida(from, session) {
        const greeting = businessHoursService.getGreeting();
        
        await sendTextMessage(from, 
            `${greeting}! 👋\n\n` +
            `Bienvenido a *${process.env.BUSINESS_NAME}*\n\n` +
            `Soy tu asistente virtual y estoy aquí para ayudarte.\n\n` +
            `¿En qué puedo ayudarte hoy?\n\n` +
            `1️⃣ Solicitar una cotización\n` +
            `2️⃣ Información de productos\n` +
            `3️⃣ Hablar con ventas\n` +
            `4️⃣ Soporte técnico\n\n` +
            `Por favor, escribe el número de la opción deseada.`
        );
        
        // Actualizar estado
        session.currentState = 'menu_principal';
        await session.save();
    }
    
    async handleMenuPrincipal(from, message, session) {
        const option = message.trim();
        
        if (option === '1' || message.toLowerCase().includes('cotiza')) {
            // Verificar horario (opcional)
            if (!businessHoursService.isBusinessHours()) {
                await sendTextMessage(from, 
                    `🌙 Estamos fuera del horario de atención.\n\n` +
                    `Nuestro horario es: ${businessHoursService.formatBusinessHours()}\n\n` +
                    `De todas formas, puedo tomar tu solicitud y un ejecutivo te contactará el ${businessHoursService.getNextBusinessDay()}.\n\n` +
                    `¿Deseas continuar? Responde *SI* o *NO*`
                );
                session.currentState = 'confirmar_fuera_horario';
                session.data.siguienteEstado = 'captura_nombre';
            } else {
                await sendTextMessage(from, 
                    `¡Excelente! 🎯 Me encantaría ayudarte con tu cotización.\n\n` +
                    `Necesitaré algunos datos para preparar la mejor propuesta.\n\n` +
                    `Para comenzar, ¿cuál es tu *nombre completo*?`
                );
                session.currentState = 'captura_nombre';
            }
            
        } else if (option === '2' || message.toLowerCase().includes('product')) {
            await this.sendProductInfo(from);
            // Mantener en menu_principal
            setTimeout(async () => {
                await sendTextMessage(from, 
                    `¿Te interesa algún producto en particular?\n\n` +
                    `Escribe *1* para solicitar una cotización o *MENU* para ver las opciones nuevamente.`
                );
            }, 3000);
            
        } else if (option === '3' || message.toLowerCase().includes('venta')) {
            await sendTextMessage(from, 
                `📞 *Contacto de Ventas*\n\n` +
                `Puedes contactarnos por:\n` +
                `📱 WhatsApp: +54 11 1234-5678\n` +
                `📧 Email: ventas@empresa.com\n` +
                `🕐 Horario: ${businessHoursService.formatBusinessHours()}\n\n` +
                `¿Prefieres que te contactemos? Escribe *SI* y tomaré tus datos.`
            );
            
        } else if (option === '4' || message.toLowerCase().includes('soporte')) {
            await sendTextMessage(from, 
                `🛠️ *Soporte Técnico*\n\n` +
                `Para soporte técnico:\n` +
                `📧 Email: soporte@empresa.com\n` +
                `💬 Portal: soporte.empresa.com\n` +
                `📱 WhatsApp Soporte: +54 11 9876-5432\n\n` +
                `Escribe *MENU* para volver al menú principal.`
            );
            
        } else if (message.toLowerCase() === 'menu') {
            await this.handleBienvenida(from, session);
            return;
            
        } else {
            await sendTextMessage(from, 
                `❌ No entendí tu opción.\n\n` +
                `Por favor, escribe un número del *1* al *4* para seleccionar una opción.`
            );
        }
        
        await session.save();
    }
    
    async handleNombre(from, message, session) {
        const nombre = validationService.sanitizeText(message);
        
        if (!validationService.validateNombre(nombre)) {
            await sendTextMessage(from, 
                `Por favor, ingresa tu nombre completo (nombre y apellido) 😊\n\n` +
                `Ejemplo: *Juan Pérez*`
            );
            return;
        }
        
        const partes = nombre.split(' ');
        session.data.nombre = partes[0];
        session.data.apellido = partes.slice(1).join(' ');
        session.currentState = 'captura_email';
        
        await sendTextMessage(from, 
            `Mucho gusto *${session.data.nombre}*! 😊\n\n` +
            `Ahora necesito tu *email* para enviarte la cotización detallada.\n\n` +
            `Por favor, ingresa tu correo electrónico.`
        );
        
        await session.save();
    }
    
    async handleEmail(from, message, session) {
        const email = message.trim().toLowerCase();
        
        if (!validationService.validateEmail(email)) {
            await sendTextMessage(from, 
                `❌ El email no parece válido.\n\n` +
                `Por favor, verifica que esté correcto.\n` +
                `Ejemplo: *tunombre@empresa.com*`
            );
            return;
        }
        
        session.data.email = email;
        session.currentState = 'captura_empresa';
        
        await sendTextMessage(from, 
            `✅ Email registrado correctamente.\n\n` +
            `¿Cuál es el nombre de tu *empresa*? 🏢\n\n` +
            `(Si eres particular, escribe *Particular*)`
        );
        
        await session.save();
    }
    
    async handleEmpresa(from, message, session) {
        session.data.empresa = validationService.sanitizeText(message);
        session.currentState = 'seleccion_producto';
        
        const productos = process.env.PRODUCT_TYPES ? 
            process.env.PRODUCT_TYPES.split(',') : 
            ['ERP', 'CRM', 'E-commerce', 'Consultoría', 'Implementación', 'Soporte'];
        
        let mensajeProductos = `¿Qué tipo de producto o servicio te interesa? 📦\n\n`;
        productos.forEach((producto, index) => {
            mensajeProductos += `${index + 1}️⃣ ${producto}\n`;
        });
        mensajeProductos += `\nEscribe el *número* de tu elección.`;
        
        await sendTextMessage(from, mensajeProductos);
        await session.save();
    }
    
    async handleProducto(from, message, session) {
        const productos = process.env.PRODUCT_TYPES ? 
            process.env.PRODUCT_TYPES.split(',') : 
            ['ERP', 'CRM', 'E-commerce', 'Consultoría', 'Implementación', 'Soporte'];
        
        const index = parseInt(message) - 1;
        
        if (isNaN(index) || index < 0 || index >= productos.length) {
            await sendTextMessage(from, 
                `❌ Opción no válida.\n\n` +
                `Por favor, escribe un número del 1 al ${productos.length}.`
            );
            return;
        }
        
        session.data.tipoProducto = productos[index];
        session.currentState = 'captura_necesidades';
        
        await sendTextMessage(from, 
            `Excelente elección! Has seleccionado *${session.data.tipoProducto}* 🎯\n\n` +
            `Para preparar una propuesta personalizada, cuéntame:\n\n` +
            `¿Cuáles son tus *principales necesidades* o desafíos actuales?\n\n` +
            `💡 _Mientras más detalles me des, mejor podré ayudarte._`
        );
        
        await session.save();
    }
    
    async handleNecesidades(from, message, session) {
        const necesidades = validationService.sanitizeText(message);
        
        if (necesidades.length < 20) {
            await sendTextMessage(from, 
                `Por favor, dame más detalles sobre tus necesidades 📝\n\n` +
                `Esto me ayudará a preparar una mejor propuesta.\n\n` +
                `Por ejemplo:\n` +
                `- ¿Qué problemas buscas resolver?\n` +
                `- ¿Cuántos usuarios lo utilizarían?\n` +
                `- ¿Qué funcionalidades son prioritarias?`
            );
            return;
        }
        
        session.data.necesidades = necesidades;
        session.currentState = 'captura_presupuesto';
        
        await sendTextMessage(from, 
            `Entiendo perfectamente tus necesidades 💡\n\n` +
            `¿Cuál es el *presupuesto estimado* para este proyecto? 💰\n\n` +
            `Puedes indicar:\n` +
            `• Un monto aproximado (ej: 50000)\n` +
            `• Un rango (ej: 30k-50k)\n` +
            `• O un límite (ej: hasta 100 mil)\n\n` +
            `_Esta información es confidencial y nos ayuda a diseñar la mejor solución._`
        );
        
        await session.save();
    }
    
    async handlePresupuesto(from, message, session) {
        const presupuesto = validationService.parsePresupuesto(message);
        
        if (!presupuesto.valido || presupuesto.max <= 0) {
            await sendTextMessage(from, 
                `❌ No pude entender el presupuesto.\n\n` +
                `Por favor, ingresa un monto o rango.\n\n` +
                `Ejemplos válidos:\n` +
                `• 50000\n` +
                `• 30k a 50k\n` +
                `• entre 100 mil y 200 mil\n` +
                `• hasta 500000`
            );
            return;
        }
        
        session.data.presupuesto = presupuesto;
        session.currentState = 'captura_urgencia';
        
        await sendTextMessage(from, 
            `✅ Presupuesto registrado.\n\n` +
            `¿Cuál es tu *urgencia* para implementar esta solución? ⏰\n\n` +
            `1️⃣ Inmediata (esta semana)\n` +
            `2️⃣ En 1 mes\n` +
            `3️⃣ En 3 meses\n` +
            `4️⃣ En 6 meses\n` +
            `5️⃣ Solo explorando opciones\n\n` +
            `Escribe el número de tu elección.`
        );
        
        await session.save();
    }
    
    async handleUrgencia(from, message, session) {
        const urgenciaMap = {
            '1': 'inmediata',
            '2': '1_mes',
            '3': '3_meses',
            '4': '6_meses',
            '5': 'explorando'
        };
        
        const urgencia = urgenciaMap[message.trim()];
        
        if (!urgencia) {
            // Intentar detectar por texto
            const urgenciaDetectada = validationService.detectUrgencia(message);
            if (urgenciaDetectada) {
                session.data.urgencia = urgenciaDetectada;
            } else {
                await sendTextMessage(from, 
                    `❌ Por favor, escribe un número del 1 al 5.`
                );
                return;
            }
        } else {
            session.data.urgencia = urgencia;
        }
        
        session.currentState = 'confirmacion';
        
        // Generar resumen
        const resumen = this.generarResumen(session.data);
        
        await sendTextMessage(from, resumen);
        
        setTimeout(async () => {
            await sendTextMessage(from, 
                `¿Los datos son correctos? ✅\n\n` +
                `1️⃣ *SI* - Confirmar y enviar\n` +
                `2️⃣ *EDITAR* - Modificar algún dato\n` +
                `3️⃣ *CANCELAR* - Cancelar solicitud`
            );
        }, 2000);
        
        await session.save();
    }
    
    async handleConfirmacion(from, message, session) {
        const opcion = message.toLowerCase().trim();
        
        if (opcion === '1' || opcion === 'si' || opcion === 'sí') {
            // Crear la oportunidad
            const opportunity = await this.createOpportunity(session);
            
            await sendTextMessage(from, 
                `¡Excelente! ✅ Tu solicitud ha sido registrada exitosamente.\n\n` +
                `📋 *Número de referencia:* ${opportunity.referenceNumber}\n` +
                `📊 *Prioridad asignada:* ${this.getPriorityText(opportunity.leadScore)}\n\n` +
                `📧 Recibirás tu cotización detallada en *${session.data.email}* dentro de las próximas 24 horas hábiles.\n\n` +
                `Un ejecutivo de ventas se pondrá en contacto contigo muy pronto.\n\n` +
                `¡Gracias por confiar en ${process.env.BUSINESS_NAME}! 🙌`
            );
            
            console.log('=== OPORTUNIDAD CREADA ===');
            // TODO: Aquí llamarías a NetSuite cuando esté listo
             await netsuiteService.createOpportunity(opportunity);
            
            session.currentState = 'completado';
            await session.save();
            
            // Eliminar sesión después de 5 minutos
            setTimeout(() => {
                sessionService.deleteSession(from);
            }, 300000);
            
        } else if (opcion === '2' || opcion === 'editar') {
            await sendTextMessage(from, 
                `¿Qué dato deseas editar? ✏️\n\n` +
                `1️⃣ Nombre\n` +
                `2️⃣ Email\n` +
                `3️⃣ Empresa\n` +
                `4️⃣ Producto/Servicio\n` +
                `5️⃣ Necesidades\n` +
                `6️⃣ Presupuesto\n` +
                `7️⃣ Urgencia\n\n` +
                `Escribe el número del dato a modificar.`
            );
            session.currentState = 'edicion';
            await session.save();
            
        } else if (opcion === '3' || opcion === 'cancelar') {
            await sendTextMessage(from, 
                `❌ Solicitud cancelada.\n\n` +
                `Si necesitas algo más, no dudes en contactarnos.\n\n` +
                `¡Que tengas un excelente día! 👋`
            );
            await sessionService.deleteSession(from);
            
        } else {
            await sendTextMessage(from, 
                `Por favor, escribe:\n` +
                `*1* para confirmar\n` +
                `*2* para editar\n` +
                `*3* para cancelar`
            );
        }
    }
    
    async handleEdicion(from, message, session) {
        const opcion = message.trim();
        const mapaEdicion = {
            '1': 'captura_nombre',
            '2': 'captura_email',
            '3': 'captura_empresa',
            '4': 'seleccion_producto',
            '5': 'captura_necesidades',
            '6': 'captura_presupuesto',
            '7': 'captura_urgencia'
        };
        
        const nuevoEstado = mapaEdicion[opcion];
        
        if (!nuevoEstado) {
            await sendTextMessage(from, 
                `❌ Opción no válida. Escribe un número del 1 al 7.`
            );
            return;
        }
        
        session.currentState = nuevoEstado;
        await session.save();
        
        // Reenviar la pregunta correspondiente
        const mensajes = {
            'captura_nombre': '¿Cuál es tu nombre completo?',
            'captura_email': '¿Cuál es tu email?',
            'captura_empresa': '¿Cuál es el nombre de tu empresa?',
            'seleccion_producto': '¿Qué producto o servicio te interesa? (ver opciones arriba)',
            'captura_necesidades': '¿Cuáles son tus principales necesidades?',
            'captura_presupuesto': '¿Cuál es tu presupuesto estimado?',
            'captura_urgencia': '¿Cuál es tu urgencia? (1-5)'
        };
        
        await sendTextMessage(from, mensajes[nuevoEstado]);
    }
    
    async handleCompletado(from, message, session) {
        await sendTextMessage(from, 
            `Tu solicitud ya fue registrada con el número *${session.data.referenceNumber || 'N/A'}* 📋\n\n` +
            `Si necesitas algo más, escribe *MENU* para ver las opciones.`
        );
    }
    
    async createOpportunity(session) {
        try {
            const opportunity = new Opportunity({
                phoneNumber: session.phoneNumber,
                leadInfo: {
                    nombre: session.data.nombre,
                    apellido: session.data.apellido,
                    nombreCompleto: `${session.data.nombre} ${session.data.apellido}`,
                    email: session.data.email,
                    empresa: session.data.empresa
                },
                opportunityDetails: {
                    tipoProducto: session.data.tipoProducto,
                    presupuesto: {
                        min: session.data.presupuesto.min,
                        max: session.data.presupuesto.max,
                        textoOriginal: session.data.presupuesto.texto
                    },
                    urgencia: session.data.urgencia,
                    necesidades: session.data.necesidades
                },
                metrics: {
                    tiempoCompletado: Math.floor((Date.now() - session.data.inicioConversacion) / 1000),
                    mensajesIntercambiados: session.data.numeroInteracciones
                }
            });
            
            // Calcular score automático
            opportunity.calculateScore();
            
            // Guardar en MongoDB
            await opportunity.save();
            
            console.log(`✅ Oportunidad creada: ${opportunity.referenceNumber} - Score: ${opportunity.leadScore}`);
            
            // Guardar referencia en la sesión
            session.data.referenceNumber = opportunity.referenceNumber;
            await session.save();
            
            return opportunity;
            
        } catch (error) {
            console.error('❌ Error creando oportunidad:', error);
            throw error;
        }
    }
    
    generarResumen(data) {
        const urgenciaTexto = {
            'inmediata': 'Inmediata 🔥',
            '1_mes': 'En 1 mes 📅',
            '3_meses': 'En 3 meses 📆',
            '6_meses': 'En 6 meses 🗓️',
            'explorando': 'Explorando opciones 🔍'
        };
        
        return `📋 *RESUMEN DE TU SOLICITUD*\n` +
            `━━━━━━━━━━━━━━━━━━━\n\n` +
            `👤 *Nombre:* ${data.nombre} ${data.apellido}\n` +
            `📧 *Email:* ${data.email}\n` +
            `🏢 *Empresa:* ${data.empresa}\n` +
            `📦 *Producto/Servicio:* ${data.tipoProducto}\n` +
            `💰 *Presupuesto:* $${data.presupuesto.min.toLocaleString('es-AR')} - $${data.presupuesto.max.toLocaleString('es-AR')}\n` +
            `⏰ *Urgencia:* ${urgenciaTexto[data.urgencia]}\n` +
            `📝 *Necesidades:* ${data.necesidades.substring(0, 100)}${data.necesidades.length > 100 ? '...' : ''}\n` +
            `━━━━━━━━━━━━━━━━━━━`;
    }
    
    getPriorityText(score) {
        if (score >= 70) return '🔥 Alta (Cliente potencial calificado)';
        if (score >= 40) return '⭐ Media (Requiere seguimiento)';
        return '📋 Estándar (En evaluación)';
    }
    
    async sendProductInfo(from) {
        await sendTextMessage(from, 
            `📦 *NUESTROS PRODUCTOS Y SERVICIOS*\n` +
            `━━━━━━━━━━━━━━━━━━━\n\n` +
            `🔷 *Software ERP*\n` +
            `Sistema integral de gestión empresarial\n` +
            `• Contabilidad y finanzas\n` +
            `• Inventario y logística\n` +
            `• Recursos humanos\n` +
            `_Desde $50,000_\n\n` +
            `🔷 *CRM Profesional*\n` +
            `Gestión completa de clientes\n` +
            `• Pipeline de ventas\n` +
            `• Automatización de marketing\n` +
            `• Análisis y reportes\n` +
            `_Desde $20,000_\n\n` +
            `🔷 *E-Commerce*\n` +
            `Tienda online completa\n` +
            `• Catálogo de productos\n` +
            `• Pasarela de pagos\n` +
            `• Gestión de envíos\n` +
            `_Desde $15,000_\n\n` +
            `━━━━━━━━━━━━━━━━━━━`
        );
    }
}

module.exports = new OpportunityFlowService();