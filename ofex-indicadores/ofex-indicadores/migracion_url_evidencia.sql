-- Migracion: agregar campo url_evidencia a registros_indicador
-- Ejecutar en PostgreSQL una sola vez
ALTER TABLE registros_indicador
ADD COLUMN IF NOT EXISTS url_evidencia VARCHAR(1000) NULL;
