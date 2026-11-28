import { CONTACTO } from "@/components/landing/contacto";
import { dinero } from "@/lib/fechas";
import { desglosePlan } from "@/lib/stripe/suscripcion";
import { PLANES, PLANES_DE_PAGO } from "@/modules/registry";
import type { Guiada } from "./guiadas";

/** Se arman en el servidor para que los precios salgan del mismo lugar que la página. */
export function respuestasGuiadas(): Guiada[] {
  const planes = PLANES_DE_PAGO.map((id) => `${PLANES[id].nombre} ${dinero(desglosePlan(PLANES[id].precioMxnMensual ?? 0).precioCentavos, "MXN")}`).join(", ");
  return [
    { claves: ["factur", "cfdi", "timbr", "invoic"], respuesta: "La emisión de facturas CFDI todavía no está disponible; llegará próximamente. Si es indispensable para ti, platiquémoslo por WhatsApp." },
    { claves: ["implementacion", "instalacion inicial", "capacitacion", "descuento", "implementation", "training", "discount"], respuesta: "Eso se cotiza según tu operación. Escríbenos por WhatsApp y te respondemos." },
    { claves: ["demo", "demostracion", "cita", "llamada", "contacto", "asesor", "persona", "appointment", "call", "contact", "advisor", "person"], respuesta: `Con gusto. Elige tu horario con el botón "Agenda una demostración" de la página, o llámanos al ${CONTACTO.telefonoVisible}.` },
    { claves: ["sitio", "pagina web", "website", "web", "motor de reserva", "book engine", "booking", "reservas en linea"], respuesta: "También creamos tu sitio web con motor de reservas a la medida, aparte de los planes. Hay un ejemplo en la sección Sitio web; se cotiza por WhatsApp." },
    { claves: ["buce", "pesca", "diving", "dive", "fishing"], respuesta: "Buceo y pesca llegan próximamente. Escríbenos por WhatsApp y te contamos." },
    { claves: ["import", "excel", "csv", "migrar"], respuesta: "La importación desde Excel o CSV llega próximamente. Escríbenos por WhatsApp si quieres saber cómo cargar tu información." },
    { claves: ["prueba", "probar", "gratis", "registr", "tarjeta", "empez", "empiez", "trial", "try", "free", "sign up", "register", "card", "start"], respuesta: "Lo mejor es una demostración: toca \"Continuar en WhatsApp\". Cada plan incluye un arranque de implementación que se cotiza según la operación." },
    { claves: ["incluye", "include"], respuesta: "Control: calendario, horarios, ingresos, gastos y flota. Gestión suma inventario, equipo, transporte y actividades. Enterprise suma conciliación, asistencia y nómina, comisiones y reportes. Facturación, buceo y pesca: próximamente." },
    { claves: ["precio", "cuesta", "costo", "cuanto", "plan", "mensual", "cobra", "price", "pricing", "cost", "how much", "monthly"], respuesta: `Precios al mes, más cargo por servicio de pago e IVA: ${planes}. En la sección Planes ves el total y lo que incluye cada uno.` },
    { claves: ["celular", "movil", "telefono", "app", "iphone", "android", "mobile", "phone"], respuesta: "Sí funciona en el celular: se instala desde el navegador. Necesita internet y no está en las tiendas de aplicaciones." },
    { claves: ["actividad", "tour", "charter", "renta", "yate", "barco", "embarcacion", "modulo", "hace", "activit", "rental", "yacht", "boat", "vessel", "module"], respuesta: "Maneja reservas y calendario, flota, equipo, actividades, finanzas, inventario, transporte y reportes. Lo que se incluye depende del plan. ¿Quieres agendar una demostración?" },
  ];
}
