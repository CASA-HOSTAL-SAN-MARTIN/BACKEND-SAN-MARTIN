# Respaldos MySQL y prueba de restauración

## Requisitos

- Windows PowerShell 5.1 o superior.
- `mysqldump` y `mysql` de MySQL disponibles en `PATH`.
- Una cuenta de servicio con acceso de lectura al archivo `.env`, permiso de conexión y permiso para respaldar la base.
- Espacio de almacenamiento protegido fuera del repositorio. Se puede definir `BACKUP_DIR`; por defecto se usa `%USERPROFILE%\casa-estudiantil-backups`.

El script lee `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` del entorno o del `.env`. La contraseña se pasa al proceso `mysqldump` mediante `MYSQL_PWD`, no como argumento de línea de comandos. Los archivos comprimidos contienen datos sensibles: limita el acceso a la carpeta y almacénala en un disco protegido.

## Generar respaldo manual

Desde la raíz del repositorio:

```powershell
.\database\backup\backup.ps1
```

El archivo resultante tiene el formato `casa-estudiantil-AAAAmmdd-HHmmss.sql.zip`. El script no elimina respaldos anteriores; define y aplica una política de retención en el almacenamiento operativo.

## Programar respaldos diarios

Ejecuta una vez desde una sesión de Windows con permisos para registrar tareas:

```powershell
.\database\backup\register-backup-task.ps1
```

Se solicitarán las credenciales de una cuenta de servicio que pueda leer `.env` y conectarse a MySQL. La tarea queda programada diariamente a las 02:00 y puede inspeccionarse desde el Programador de tareas de Windows. Para cambiar el horario:

```powershell
.\database\backup\register-backup-task.ps1 -StartTime '3:30AM'
```

Verifica periódicamente el historial de la tarea y que se generen archivos nuevos en la carpeta configurada.

## Prueba de restauración

Realiza la prueba en una instancia MySQL aislada, nunca sobre la base de producción:

1. Copia un `.sql.zip` reciente a una carpeta temporal protegida y extráelo.
2. Crea una base vacía, por ejemplo `casa_estudiantil_restore_test`, con `utf8mb4` y `utf8mb4_unicode_ci`.
3. Restaura el `.sql` extraído en esa base con MySQL Workbench o desde el símbolo del sistema:

   ```text
   mysql -h <host-prueba> -P <puerto> -u <usuario-prueba> -p casa_estudiantil_restore_test < <respaldo.sql>
   ```

4. Comprueba que existen las tablas esperadas (`usuarios`, `asignaciones_cama`, `contratos`, `pagos`) y que sus recuentos de filas concuerdan con los resultados de `SELECT COUNT(*)` ejecutados antes del respaldo.
5. Ejecuta las consultas funcionales básicas en el entorno aislado y registra fecha, archivo, versión de MySQL, resultado y duración de la restauración.
6. Elimina la base y los archivos temporales de prueba solo después de comprobar que se trata del entorno aislado y de conservar el registro de la prueba.

La restauración de prueba debe ejecutarse y registrarse en el entorno del equipo antes de afirmar que el procedimiento está validado; el repositorio solo documenta los pasos.
