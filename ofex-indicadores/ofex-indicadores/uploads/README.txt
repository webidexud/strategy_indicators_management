DIRECTORIO DE ARCHIVOS ADJUNTOS - OFEX INDICADORES
===================================================

Los archivos soporte adjuntados en cada registro se guardan en esta carpeta.

Para cambiar la ubicacion de almacenamiento, edita docker-compose.yml:

  volumes:
    - ./uploads:/uploads        <- carpeta actual (relativa al proyecto)
    - /ruta/nueva:/uploads      <- para apuntar a otra carpeta del servidor
    - /mnt/owncloud:/uploads    <- ejemplo: montar OwnCloud u otro storage

El nombre interno (/uploads) no cambia. Solo cambia la parte izquierda
del mapeo (la ruta en el servidor host).
