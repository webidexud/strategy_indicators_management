from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import text, func
from typing import List, Optional
from decimal import Decimal
import os, uuid, aiofiles, time

from app.db.database import get_db, engine, DATABASE_URL
from app.models.models import Area, Indicador, RegistroIndicador, EstadoSemaforo, TipoMedicion
from app.schemas.schemas import AreaOut, IndicadorOut, IndicadorConRegistros, RegistroOut

router = APIRouter()
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "/uploads")


@router.get("/health")
def health_check():
    try:
        start = time.time()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            elapsed = round((time.time() - start) * 1000, 1)
            areas       = conn.execute(text("SELECT COUNT(*) FROM areas")).scalar()
            indicadores = conn.execute(text("SELECT COUNT(*) FROM indicadores")).scalar()
            registros   = conn.execute(text("SELECT COUNT(*) FROM registros_indicador")).scalar()
            version     = conn.execute(text("SELECT version()")).scalar()
        return JSONResponse(status_code=200, content={
            "estado": "OK", "mensaje": "Conexion exitosa a PostgreSQL",
            "latencia_ms": elapsed, "servidor": "10.20.100.31:5433",
            "version_db": version[:60] if version else "",
            "base_de_datos": {"areas": areas, "indicadores": indicadores, "registros": registros}
        })
    except Exception as e:
        msg = str(e)
        diag = ("No se puede alcanzar el servidor." if "Connection refused" in msg
                else "Credenciales incorrectas." if "password authentication" in msg
                else "La base de datos no existe." if "does not exist" in msg
                else "Error inesperado.")
        return JSONResponse(status_code=503, content={
            "estado": "ERROR", "mensaje": "No se pudo conectar a PostgreSQL",
            "diagnostico": diag, "error_tipo": type(e).__name__, "error_detalle": msg[:500]
        })


@router.get("/areas", response_model=List[AreaOut])
def get_areas(db: Session = Depends(get_db)):
    return db.query(Area).order_by(Area.orden).all()


@router.get("/areas/{area_id}/indicadores", response_model=List[IndicadorOut])
def get_indicadores_por_area(area_id: int, db: Session = Depends(get_db)):
    area = db.query(Area).filter(Area.id == area_id).first()
    if not area:
        raise HTTPException(404, "Area no encontrada")
    return db.query(Indicador).filter(Indicador.area_id == area_id).order_by(Indicador.orden).all()


@router.get("/areas/{area_id}/indicadores/con-conteo")
def get_indicadores_con_conteo(area_id: int, db: Session = Depends(get_db)):
    """Indicadores con cantidad de registros por cada uno"""
    area = db.query(Area).filter(Area.id == area_id).first()
    if not area:
        raise HTTPException(404, "Area no encontrada")
    rows = (
        db.query(Indicador, func.count(RegistroIndicador.id).label("total_registros"))
        .outerjoin(RegistroIndicador, RegistroIndicador.indicador_id == Indicador.id)
        .filter(Indicador.area_id == area_id)
        .group_by(Indicador.id)
        .order_by(Indicador.orden)
        .all()
    )
    result = []
    for ind, total in rows:
        result.append({
            "id": ind.id, "nombre": ind.nombre, "descripcion": ind.descripcion,
            "meta": ind.meta, "frecuencia": ind.frecuencia,
            "tipo_medicion": ind.tipo_medicion.value, "orden": ind.orden,
            "area_id": ind.area_id, "total_registros": total
        })
    return result


@router.get("/registros/tabla")
def get_tabla_registros(
    db: Session = Depends(get_db),
    area_id: Optional[int] = Query(None),
    indicador_id: Optional[int] = Query(None),
    semaforo: Optional[str] = Query(None),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100)
):
    """Tabla global de registros con filtros"""
    q = (
        db.query(RegistroIndicador, Indicador, Area)
        .join(Indicador, Indicador.id == RegistroIndicador.indicador_id)
        .join(Area, Area.id == Indicador.area_id)
    )
    if area_id:
        q = q.filter(Indicador.area_id == area_id)
    if indicador_id:
        q = q.filter(RegistroIndicador.indicador_id == indicador_id)
    if semaforo:
        q = q.filter(RegistroIndicador.semaforo == semaforo)
    if fecha_desde:
        q = q.filter(RegistroIndicador.fecha_registro >= fecha_desde)
    if fecha_hasta:
        q = q.filter(RegistroIndicador.fecha_registro <= fecha_hasta + " 23:59:59")

    total = q.count()
    rows = q.order_by(RegistroIndicador.fecha_registro.desc()).offset((page - 1) * per_page).limit(per_page).all()

    result = []
    for reg, ind, area in rows:
        result.append({
            "id": reg.id,
            "fecha_registro": reg.fecha_registro.isoformat(),
            "area": area.nombre,
            "area_color": area.color_hex,
            "indicador": ind.nombre,
            "indicador_id": ind.id,
            "tipo_medicion": ind.tipo_medicion.value,
            "valor_numerico": float(reg.valor_numerico) if reg.valor_numerico is not None else None,
            "valor_texto": reg.valor_texto,
            "comentario": reg.comentario,
            "semaforo": reg.semaforo.value,
            "archivo_nombre": reg.archivo_nombre,
            "archivo_path": reg.archivo_path,
            "url_evidencia": reg.url_evidencia,
        })
    return {"total": total, "page": page, "per_page": per_page, "pages": -(-total // per_page), "registros": result}


@router.get("/indicadores/{indicador_id}", response_model=IndicadorConRegistros)
def get_indicador(indicador_id: int, db: Session = Depends(get_db)):
    ind = (db.query(Indicador)
           .options(joinedload(Indicador.registros), joinedload(Indicador.area))
           .filter(Indicador.id == indicador_id).first())
    if not ind:
        raise HTTPException(404, "Indicador no encontrado")
    return ind


@router.post("/indicadores/{indicador_id}/registros", response_model=RegistroOut)
async def crear_registro(
    indicador_id: int,
    valor_numerico: Optional[str] = Form(None),
    valor_texto: Optional[str] = Form(None),
    comentario: Optional[str] = Form(None),
    semaforo: str = Form("sin_dato"),
    url_evidencia: Optional[str] = Form(None),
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
        url_evidencia=url_evidencia or None,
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
