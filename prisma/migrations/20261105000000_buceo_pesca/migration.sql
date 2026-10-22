-- CreateEnum
CREATE TYPE "TipoActividad" AS ENUM ('GENERAL', 'BUCEO', 'PESCA');

-- CreateEnum
CREATE TYPE "NivelBuceo" AS ENUM ('SIN_CERTIFICACION', 'OPEN_WATER', 'ADVANCED', 'RESCUE', 'DIVEMASTER', 'INSTRUCTOR');

-- CreateEnum
CREATE TYPE "TipoEquipoBuceo" AS ENUM ('CHALECO', 'REGULADOR', 'TRAJE', 'ALETAS', 'MASCARA', 'TANQUE', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoEquipoBuceo" AS ENUM ('DISPONIBLE', 'MANTENIMIENTO', 'BAJA');

-- AlterTable
ALTER TABLE "Actividad" ADD COLUMN     "nivelMinimo" "NivelBuceo",
ADD COLUMN     "profundidadMaxM" INTEGER,
ADD COLUMN     "tipo" "TipoActividad" NOT NULL DEFAULT 'GENERAL';

-- AlterTable
ALTER TABLE "SalidaActividad" ADD COLUMN     "zonaPescaId" TEXT;

-- CreateTable
CREATE TABLE "Buceador" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "reservaActividadId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nivel" "NivelBuceo" NOT NULL DEFAULT 'SIN_CERTIFICACION',
    "agencia" TEXT,
    "numeroCertificacion" TEXT,
    "ultimaInmersion" DATE,
    "fichaMedicaOk" BOOLEAN NOT NULL DEFAULT false,
    "exencionFirmada" BOOLEAN NOT NULL DEFAULT false,
    "exencionFirmadaEn" TIMESTAMP(3),
    "talla" TEXT,
    "notas" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Buceador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EquipoBuceo" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipo" "TipoEquipoBuceo" NOT NULL,
    "codigo" TEXT NOT NULL,
    "talla" TEXT,
    "descripcion" TEXT,
    "mezcla" TEXT,
    "estado" "EstadoEquipoBuceo" NOT NULL DEFAULT 'DISPONIBLE',
    "proximaRevision" DATE,
    "notas" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EquipoBuceo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AsignacionEquipoBuceo" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "salidaId" TEXT NOT NULL,
    "buceadorId" TEXT NOT NULL,
    "equipoId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AsignacionEquipoBuceo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EspeciePesca" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombreCientifico" TEXT,
    "vedaDesdeMes" INTEGER,
    "vedaHastaMes" INTEGER,
    "tallaMinimaCm" INTEGER,
    "notas" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EspeciePesca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZonaPesca" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ZonaPesca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapturaPesca" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "salidaId" TEXT NOT NULL,
    "reservaActividadId" TEXT,
    "especieId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL DEFAULT 1,
    "pesoGramos" INTEGER,
    "tallaCm" INTEGER,
    "liberada" BOOLEAN NOT NULL DEFAULT false,
    "notas" TEXT,
    "registradaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CapturaPesca_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Buceador_tenantId_idx" ON "Buceador"("tenantId");

-- CreateIndex
CREATE INDEX "Buceador_reservaActividadId_idx" ON "Buceador"("reservaActividadId");

-- CreateIndex
CREATE INDEX "EquipoBuceo_tenantId_idx" ON "EquipoBuceo"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "EquipoBuceo_tenantId_codigo_key" ON "EquipoBuceo"("tenantId", "codigo");

-- CreateIndex
CREATE INDEX "AsignacionEquipoBuceo_tenantId_idx" ON "AsignacionEquipoBuceo"("tenantId");

-- CreateIndex
CREATE INDEX "AsignacionEquipoBuceo_buceadorId_idx" ON "AsignacionEquipoBuceo"("buceadorId");

-- CreateIndex
CREATE INDEX "AsignacionEquipoBuceo_equipoId_idx" ON "AsignacionEquipoBuceo"("equipoId");

-- CreateIndex
CREATE UNIQUE INDEX "AsignacionEquipoBuceo_salidaId_equipoId_key" ON "AsignacionEquipoBuceo"("salidaId", "equipoId");

-- CreateIndex
CREATE INDEX "EspeciePesca_tenantId_idx" ON "EspeciePesca"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "EspeciePesca_tenantId_nombre_key" ON "EspeciePesca"("tenantId", "nombre");

-- CreateIndex
CREATE INDEX "ZonaPesca_tenantId_idx" ON "ZonaPesca"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "ZonaPesca_tenantId_nombre_key" ON "ZonaPesca"("tenantId", "nombre");

-- CreateIndex
CREATE INDEX "CapturaPesca_tenantId_salidaId_idx" ON "CapturaPesca"("tenantId", "salidaId");

-- CreateIndex
CREATE INDEX "CapturaPesca_especieId_idx" ON "CapturaPesca"("especieId");

-- CreateIndex
CREATE INDEX "Actividad_tenantId_tipo_idx" ON "Actividad"("tenantId", "tipo");

-- AddForeignKey
ALTER TABLE "SalidaActividad" ADD CONSTRAINT "SalidaActividad_zonaPescaId_fkey" FOREIGN KEY ("zonaPescaId") REFERENCES "ZonaPesca"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Buceador" ADD CONSTRAINT "Buceador_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Buceador" ADD CONSTRAINT "Buceador_reservaActividadId_fkey" FOREIGN KEY ("reservaActividadId") REFERENCES "ReservaActividad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquipoBuceo" ADD CONSTRAINT "EquipoBuceo_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsignacionEquipoBuceo" ADD CONSTRAINT "AsignacionEquipoBuceo_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsignacionEquipoBuceo" ADD CONSTRAINT "AsignacionEquipoBuceo_salidaId_fkey" FOREIGN KEY ("salidaId") REFERENCES "SalidaActividad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsignacionEquipoBuceo" ADD CONSTRAINT "AsignacionEquipoBuceo_buceadorId_fkey" FOREIGN KEY ("buceadorId") REFERENCES "Buceador"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsignacionEquipoBuceo" ADD CONSTRAINT "AsignacionEquipoBuceo_equipoId_fkey" FOREIGN KEY ("equipoId") REFERENCES "EquipoBuceo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EspeciePesca" ADD CONSTRAINT "EspeciePesca_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZonaPesca" ADD CONSTRAINT "ZonaPesca_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapturaPesca" ADD CONSTRAINT "CapturaPesca_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapturaPesca" ADD CONSTRAINT "CapturaPesca_salidaId_fkey" FOREIGN KEY ("salidaId") REFERENCES "SalidaActividad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapturaPesca" ADD CONSTRAINT "CapturaPesca_reservaActividadId_fkey" FOREIGN KEY ("reservaActividadId") REFERENCES "ReservaActividad"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapturaPesca" ADD CONSTRAINT "CapturaPesca_especieId_fkey" FOREIGN KEY ("especieId") REFERENCES "EspeciePesca"("id") ON DELETE RESTRICT ON UPDATE CASCADE;



-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────────────────
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['Buceador','EquipoBuceo','AsignacionEquipoBuceo','EspeciePesca','ZonaPesca','CapturaPesca']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY tenant_aislado ON %I USING ("tenantId" = current_setting(''app.tenant_id'', true)) WITH CHECK ("tenantId" = current_setting(''app.tenant_id'', true))',
      t);
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO erp_app;

-- Buceo y Pesca vienen desde el plan Gestión (y en la prueba): se activan a las empresas existentes que ya tienen Reservas
UPDATE "Tenant"
SET "modulos" = (SELECT ARRAY(SELECT DISTINCT unnest("modulos" || ARRAY['buceo', 'pesca'])))
WHERE "plan" IN ('PRUEBA', 'GESTION', 'ENTERPRISE') AND 'reservas' = ANY("modulos");
