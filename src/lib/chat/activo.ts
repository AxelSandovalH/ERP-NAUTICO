/** La IA del chat solo se usa si se encendió a propósito y hay llave. */
export const chatConIa = () => process.env.CHAT_IA === "1" && !!process.env.ANTHROPIC_API_KEY;
