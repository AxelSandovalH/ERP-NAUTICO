import { CONTACTO } from "@/components/landing/contacto";
import { dinero } from "@/lib/fechas";
import { desglosePlan } from "@/lib/stripe/suscripcion";
import { DIAS_PRUEBA } from "@/lib/suscripcion/prueba";
import { PLANES, PLANES_DE_PAGO } from "@/modules/registry";
import type { Guiada } from "./guiadas";

/** Se arman en el servidor para que los precios salgan del mismo lugar que la página. */
export function respuestasGuiadas(): Guiada[] {
  const planes = PLANES_DE_PAGO.map((id) => `${PLANES[id].nombre} ${dinero(desglosePlan(PLANES[id].precioMxnMensual ?? 0).precioCentavos, "MXN")}`).join(", ");
  return [
    { claves: ["factur", "cfdi", "timbr"], respuesta: "La emisión de facturas CFDI todavía no está disponible; llegará próximamente. Si es indispensable para ti, platiquémoslo por WhatsApp." },
    { claves: ["implementacion", "instalacion inicial", "capacitacion", "descuento"], respuesta: "Eso se cotiza según tu operación. Escríbenos por WhatsApp y te respondemos." },
    { claves: ["demo", "demostracion", "cita", "llamada", "contacto", "asesor", "persona"], respuesta: `Con gusto. Toca "Continuar en WhatsApp" o llámanos al ${CONTACTO.telefonoVisible} para agendar tu demostración.` },
    { claves: ["prueba", "probar", "gratis", "registr", "tarjeta"], respuesta: `Tienes ${DIAS_PRUEBA} días con todos los módulos disponibles, sin tarjeta. Crea tu cuenta en fleetnautic.com/registro.` },
    { claves: ["precio", "cuesta", "costo", "cuanto", "plan", "mensual", "cobra"], respuesta: `Precios al mes, más cargo por servicio de pago e IVA: ${planes}. En la sección Planes ves el total y lo que incluye cada uno.` },
    { claves: ["celular", "movil", "telefono", "app", "iphone", "android"], respuesta: "Sí funciona en el celular: se instala desde el navegador. Necesita internet y no está en las tiendas de aplicaciones." },
    { claves: ["import", "excel", "csv", "migrar"], respuesta: "Puedes importar clientes, embarcaciones, tarifas y reservas desde Excel o CSV, con vista previa antes de guardar." },
    { claves: ["buce", "pesca", "actividad", "tour", "charter", "renta", "yate", "barco", "embarcacion", "modulo", "incluye", "hace"], respuesta: "Maneja reservas y calendario, flota, equipo, actividades, buceo, pesca, finanzas, inventario, transporte y reportes. Lo que se incluye depende del plan. ¿Quieres probarlo o agendar una demostración?" },
  ];
}
