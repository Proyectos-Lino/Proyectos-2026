# Portal de resultados para estudiantes

Portal de autocorrección para exámenes de admisión. El administrador configura convocatorias, reglas y claves desde DBF. El postulante ingresa sus datos y alternativas, obtiene su puntaje y puede recuperar o corregir su resultado por DNI.

## Estructura

- `backend/` contiene Java 21, Spring Boot, Spring Security, JDBC, Flyway y PostgreSQL. Separa controladores, servicios, modelos y repositorios por módulo.
- `frontend/` contiene React, TypeScript y Vite. Las rutas de administración se cargan a demanda.
- `compose.yaml` ejecuta PostgreSQL, API y Nginx. El navegador usa un único origen y Nginx dirige `/api/` al servicio interno.
- `qa/load.mjs` realiza consultas y calificaciones sintéticas en una instancia local.

## Prueba local en Windows

El perfil local usa la base `portal_estudiantes` en `localhost:5432` y el usuario PostgreSQL `postgres` por defecto. Crea la base si aún no existe. Flyway crea el esquema al arrancar la API.

1. En la carpeta `backend`, crea `config/application-local.properties` si no existe. Agrega `spring.datasource.password` con la contraseña de PostgreSQL. Este archivo es privado y Git lo ignora.
2. Para configurar tu administrador por primera vez, abre PowerShell en `backend` y genera el hash bcrypt. Escribe y confirma una contraseña propia cuando se te solicite:

   ~~~powershell
   .\mvnw.cmd -q dependency:copy-dependencies "-DincludeArtifactIds=spring-security-crypto,spring-jcl" "-DoutputDirectory=target/local-tools"
   java -cp "target/local-tools/*" tools/AdminPasswordHash.java
   ~~~

3. Agrega estas dos líneas a config/application-local.properties. Reemplaza el ejemplo de hash por la línea completa que imprimió el comando, incluidos los signos de dólar y sin comillas:

   ~~~properties
   portal.admin.username=admin
   portal.admin.password-hash=PEGA_AQUI_EL_HASH_BCRYPT
   ~~~

   El administrador se configura al iniciar la API y no se almacena en PostgreSQL. Si quieres cambiar el usuario o la contraseña, actualiza este archivo y reinicia la API.
4. Inicia la API desde `backend` con el perfil local:

   ~~~powershell
   .\mvnw.cmd "-Dspring-boot.run.profiles=local" spring-boot:run
   ~~~

5. En otra terminal, abre `frontend` y ejecuta `npm ci` la primera vez; luego npm run dev. Vite dirige la API a http://127.0.0.1:8080. Si cambias el puerto de la API, indica su URL con PORTAL_DEV_API.
6. Entra en [el panel de administración](http://localhost:5173/admin) con el usuario que configuraste y la contraseña que elegiste en el paso 2. Usa el puerto que muestre Vite si `5173` está ocupado.


## Claves y calificación

En **Claves por tema**, abre **Ver clave** para revisar las respuestas numeradas. Puedes editar esa clave mientras el examen esté en borrador. Una vez habilitada la consulta, la clave se conserva para su revisión.

En un examen en borrador, **Registrar clave** permite pegar de una vez las alternativas de un tema en su área. Se pueden pegar juntas o separadas por comas, espacios, tabulaciones o saltos de línea. La vista previa numera las respuestas y exige exactamente la cantidad de preguntas configurada. Usa `*` para dar una pregunta por correcta a todos. Para sustituir una clave existente se pide confirmación.

Cada DBF contiene una fila por tema, con `TEMA` y `PREG_001` hasta la última pregunta. El administrador selecciona el área de destino. Si existe `AREA`, se muestra su código y se rechaza un archivo con varios códigos. Se ignoran registros eliminados o marcados como `ANULADO`. El importador conserva las otras claves del área al actualizar un tema. Cuando un tema tiene preguntas sin clave, la vista previa exige elegir una alternativa válida o contar esa pregunta como correcta para todos, incluso si la dejaron en blanco. Puedes cancelar la carga para corregir el archivo. Todas las preguntas nuevas siguen contando en el examen. Los resultados de exámenes ya habilitados con la regla anterior conservan su criterio original. En borradores con claves incompletas anteriores, vuelve a importar las claves antes de habilitar la consulta.

Las claves y reglas quedan fijas al habilitar una convocatoria. Se puede cerrar, volver a habilitar y editar el periodo. El backend valida que la fórmula pueda evaluar los puntajes posibles del examen. Se conserva el puntaje original y, si la conversión está habilitada, la nota oficial redondeada a tres decimales.

## Pruebas

- API y procesamiento DBF con `./mvnw test` o `./mvnw.cmd test`.
- Verificación estática y compilación del frontend con `npm run lint` y `npm run build`.
- Carga de consultas y envíos con `node qa/load.mjs http://localhost:8080 ID_EXAMEN ID_TEMA 100 400 60`. Usa una base aislada con un examen abierto. La prueba escribe perfiles ficticios.

## Despliegue y datos

En **Estudiantes**, las descargas CSV y PDF aplican el examen y el texto de búsqueda de la tabla e incluyen todas las páginas del resultado filtrado. El PDF muestra las fechas en hora de Lima.

El estudiante puede seguir marcando respuestas si falla la conexión con la API. La pestaña guarda el borrador por examen y DNI durante cuatro horas y lo limpia cuando se confirma el resultado. Si se recarga la misma pestaña, se recuperan las marcas al volver a identificarse con el mismo DNI. Los datos de contacto se vuelven a pedir si aún no hay un resultado. Si se pierde la confirmación del servidor, reenviar la misma solicitud reutiliza su identificador.

Copia `.env.example` como `.env` y rellena los valores. Protege el hash bcrypt con comillas simples en el archivo. Ejecuta `docker compose up --build -d`. El frontend queda vinculado a localhost para el proxy HTTPS de entrada. PostgreSQL usa un volumen y la API solo requiere acceso interno.

En Dokploy puedes crear PostgreSQL como servicio nativo. Usa `backend` y `frontend` como contextos de compilación, con el `Dockerfile` de cada carpeta. Define `BACKEND_ORIGIN` en el frontend con la URL interna de la API. El proxy expone el puerto 8080 del frontend. Usa `SECURE_COOKIES=true` detrás de HTTPS. `DB_POOL_SIZE` controla el máximo de conexiones que abre la API, diez por defecto. `DB_POOL_WAIT_MS` limita la espera por una conexión a dos segundos por defecto. `PORTAL_HTTP_THREADS` y `PORTAL_PUBLIC_INFLIGHT` limitan el trabajo simultáneo a 48 hilos HTTP y 20 solicitudes públicas por réplica. El exceso de solicitudes públicas recibe `503` con indicación de reintento. `PORTAL_PUBLIC_WRITES_PER_IP` vale 1200 por minuto y puede ajustarse si muchos estudiantes comparten IP. Mide la latencia y los reintentos en el VPS antes de cambiar estos valores.

Las claves se cargan y validan antes del examen. El cálculo público solo usa las claves procesadas. El DNI y el resultado por examen tienen restricciones únicas. Las revisiones evitan sobreescrituras accidentales por pestañas concurrentes. El portal limita solicitudes públicas por origen y DNI, y el panel requiere sesión de administrador.

Esta versión usa solo DNI para recuperar y editar resultados durante el periodo de consulta. Cualquier persona que conozca un DNI puede recuperar o cambiar ese resultado. Los datos de contacto se consultan desde el panel administrativo. Antes de habilitar una convocatoria real, ajusta quién puede ver el panel y el tiempo de conservación de los datos con la organización.
