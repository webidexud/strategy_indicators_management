from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import text
from typing import List, Optional
from decimal import Decimal
import os, uuid, aiofiles, traceback

from app.db.database import get_db, engine, DATABASE_URL
from app.models.models import Area, Indicador, RegistroIndicador, EstadoSemaforo, TipoMedicion
from app.schemas.schemas import AreaOut, IndicadorOut, IndicadorConRegistros, RegistroOut

router = APIRouter()
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "/uploads")


# ── Health check ───────────────────────────────────────────────────────────────

@router.get("/health")
def health_check():
    # Ocultar password en la URL para mostrarla de forma segura
    safe_url = DATABASE_URL
    try:
        start = __import__("time").time()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            elapsed = round((__import__("time").time() - start) * 1000, 1)

        # Contar registros en cada tabla
        with engine.connect() as conn:
            areas = conn.execute(text("SELECT COUNT(*) FROM areas")).scalar()
            indicadores = conn.execute(text("SELECT COUNT(*) FROM indicadores")).scalar()
            registros = conn.execute(text("SELECT COUNT(*) FROM registros_indicador")).scalar()

        return JSONResponse(status_code=200, content={
            "estado": "OK",
            "mensaje": "Conexion exitosa a la base de datos",
            "latencia_ms": elapsed,
            "base_de_datos": {
                "areas": areas,
                "indicadores": indicadores,
                "registros": registros
            }
        })

    except Exception as e:
        error_msg = str(e)
        error_type = type(e).__name__

        # Diagnostico especifico segun el tipo de error
        if "2003" in error_msg or "Connection refused" in error_msg:
            diagnostico = "No se puede alcanzar el servidor. Verifica que la IP y el puerto sean correctos y que MariaDB este corriendo."
        elif "2005" in error_msg or "Unknown MySQL server host" in error_msg:
            diagnostico = "El host no existe o no se puede resolver. Verifica la IP en el archivo .env."
        elif "1045" in error_msg or "Access denied" in error_msg:
            diagnostico = "Credenciales incorrectas. Verifica usuario y contrasena."
        elif "1049" in error_msg or "Unknown database" in error_msg:
            diagnostico = "La base de datos no existe. Verifica el nombre de la BD."
        elif "2013" in error_msg or "Lost connection" in error_msg:
            diagnostico = "Se perdio la conexion. El servidor puede estar sobrecargado o hay un firewall bloqueando."
        elif "1130" in error_msg or "not allowed to connect" in error_msg:
            diagnostico = "El usuario no tiene permiso para conectarse desde esta IP. Revisa los permisos en MariaDB."
        else:
            diagnostico = "Error desconocido. Revisa los detalles abajo."

        return JSONResponse(status_code=503, content={
            "estado": "ERROR",
            "mensaje": "No se pudo conectar a la base de datos",
            "diagnostico": diagnostico,
            "error_tipo": error_type,
            "error_detalle": error_msg[:500]
        })


# ── Areas ──────────────────────────────────────────────────────────────────────

@router.get("/areas", response_model=List[AreaOut])
def get_areas(db: Session = Depends(get_db)):
    return db.query(Area).order_by(Area.orden).all()


# ── Indicadores ────────────────────────────────────────────────────────────────

@router.get("/areas/{area_id}/indicadores", response_model=List[IndicadorOut])
def get_indicadores_por_area(area_id: int, db: Session = Depends(get_db)):
    area = db.query(Area).filter(Area.id == area_id).first()
    if not area:
        raise HTTPException(404, "Area no encontrada")
    return db.query(Indicador).filter(Indicador.area_id == area_id).order_by(Indicador.orden).all()


@router.get("/indicadores/{indicador_id}", response_model=IndicadorConRegistros)
def get_indicador(indicador_id: int, db: Session = Depends(get_db)):
    ind = (db.query(Indicador)
           .options(joinedload(Indicador.registros), joinedload(Indicador.area))
           .filter(Indicador.id == indicador_id).first())
    if not ind:
        raise HTTPException(404, "Indicador no encontrado")
    return ind


# ── Registros ──────────────────────────────────────────────────────────────────

@router.post("/indicadores/{indicador_id}/registros", response_model=RegistroOut)
async def crear_registro(
    indicador_id: int,
    valor_numerico: Optional[str] = Form(None),
    valor_texto: Optional[str] = Form(None),
    comentario: Optional[str] = Form(None),
    semaforo: str = Form("sin_dato"),
    archivo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    ind = db.query(Indicador).filter(Indicador.id == indicador_id).first()
    if not ind:
        raise HTTPException(404, "Indicador no encontrado")

    archivo_nombre = None
    archivo_path = None

    if archivo and archivo.filename:
        ext = os.path.splitext(archivo.filename)[1]
        safe_name = f"{uuid.uuid4().hex}{ext}"
        dest = os.path.join(UPLOAD_DIR, safe_name)
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        async with aiofiles.open(dest, "wb") as f:
            content = await archivo.read()
            await f.write(content)
        archivo_nombre = archivo.filename
        archivo_path = safe_name

    val_num = Decimal(valor_numerico) if valor_numerico and valor_numerico.strip() else None

    registro = RegistroIndicador(
        indicador_id=indicador_id,
        valor_numerico=val_num,
        valor_texto=valor_texto or None,
        comentario=comentario or None,
        semaforo=EstadoSemaforo(semaforo),
        archivo_nombre=archivo_nombre,
        archivo_path=archivo_path,
    )
    db.add(registro)
    db.commit()
    db.refresh(registro)
    return registro


@router.delete("/registros/{registro_id}", status_code=204)
def eliminar_registro(registro_id: int, db: Session = Depends(get_db)):
    reg = db.query(RegistroIndicador).filter(RegistroIndicador.id == registro_id).first()
    if not reg:
        raise HTTPException(404, "Registro no encontrado")
    if reg.archivo_path:
        path = os.path.join(UPLOAD_DIR, reg.archivo_path)
        if os.path.exists(path):
            os.remove(path)
    db.delete(reg)
    db.commit()


@router.get("/uploads/{filename}")
def descargar_archivo(filename: str):
    path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(404, "Archivo no encontrado")
    return FileResponse(path)
