import "dotenv/config";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { createAdminClientDeScript } from "./supabase-admin";

// Cambia la contraseña de TODAS las cuentas de demostración (correo @demo.test) en Supabase Auth.
//   npm run demo:clave            pide la contraseña nueva dos veces, sin mostrarla
//   npm run demo:clave -- --listar   solo muestra las cuentas que se cambiarían
// La contraseña nunca se pasa como argumento ni se imprime.
const DOMINIO = "@demo.test";

function preguntarOculto(pregunta: string): Promise<string> {
  let mudo = false;
  const salida = new Writable({ write(trozo, _codificacion, listo) { if (!mudo) process.stdout.write(trozo); listo(); } });
  const rl = createInterface({ input: process.stdin, output: salida, terminal: true });
  return new Promise((resolver) => {
    rl.question(pregunta, (r) => { rl.close(); process.stdout.write("\n"); resolver(r); });
    mudo = true;
  });
}

async function main() {
  const admin = createAdminClientDeScript();
  const cuentas: { id: string; email: string }[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`No se pudo consultar Supabase Auth: ${error.message}`);
    for (const u of data.users) if (u.email?.endsWith(DOMINIO)) cuentas.push({ id: u.id, email: u.email });
    if (data.users.length < 200) break;
  }
  if (!cuentas.length) return console.log(`No hay cuentas ${DOMINIO}.`);
  console.log(`Cuentas de demostración:\n${cuentas.map((c) => `  ${c.email}`).join("\n")}`);
  if (process.argv.includes("--listar")) return;

  if (!process.stdin.isTTY) throw new Error("Córrelo en una terminal: la contraseña se escribe a mano.");
  const nueva = await preguntarOculto("Contraseña nueva (mínimo 14 caracteres): ");
  if (nueva.length < 14) throw new Error("Es muy corta: usa al menos 14 caracteres.");
  if ((await preguntarOculto("Escríbela otra vez: ")) !== nueva) throw new Error("No coinciden. No se cambió nada.");
  for (const c of cuentas) {
    const { error } = await admin.auth.admin.updateUserById(c.id, { password: nueva });
    if (error) throw new Error(`${c.email}: ${error.message}`);
    console.log(`✓ ${c.email}`);
  }
  console.log("Listo. Guárdala en tu gestor de contraseñas y, si corres el seed, ponla en DEMO_PASSWORD de tu .env.");
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
