# dsh-wsl-es - WSL World para DeepSeek Harness, en espanol

Bifurcacion local de `@chronosun/dsh-wsl` con la **interfaz del panel traducida al espanol**.
El codigo original esta en chino (el proyecto upstream no tiene i18n) y todos los plugins
alternativos de WSL para DSH tambien.

## Que hace

WSL World ejecuta la sesion **completa** dentro de una distribucion WSL local:

- El agente trabaja con rutas de Linux (`/home/usuario/proyectos`), no con rutas UNC de Windows.
- `PATH` limpio de login (se eliminan las rutas `/mnt/*` de interoperabilidad de Windows).
- Referencias `@archivo`, busqueda, diffs y worktrees sobre el sistema de archivos de Linux.
- La distribucion debe tener Node (por ejemplo via `mise`), es un requisito del plugin.

## Diferencias respecto al upstream

| | Upstream | Este fork |
|---|---|---|
| Idioma del panel | Chino | **Espanol** |
| Presets (`wsl-standard`, `wsl-cordis`, `wsl-ptc`, `wsl-minimal`) | Nombres y descripciones en chino | Traducidos |
| Mensajes de error internos (`broker.mjs`, `subprocess.mjs`) | Chinos | Traducidos |
| Codigo funcional | Upstream | Correcciones de rutas y de diff (ver abajo) |

El paquete se renombro a `dsh-wsl-es` para no colisionar con el original en npm.

## Correcciones sobre el upstream

- **Rutas Linux en el Host.** El sistema de archivos del Host resuelve con semantica de
  Windows, asi que una ruta de Linux (`/home/usuario/proyectos`) se reescribia como
  `\home\usuario\proyectos` y el archivo nunca se encontraba (`File not found`). Ahora el
  Host traduce la ruta al recurso compartido de la distribucion (`\\wsl.localhost\Debian\...`) y la
  lista de archivos modificados se abre bien.
- **Rutas del resumen de cambios.** Las etiquetas muestran rutas Linux y la ruta que el
  cliente abre es la de la distribucion, sin duplicar el directorio de trabajo.
- **Diff en un workspace con varios repositorios.** El workspace puede ser una carpeta
  contenedor con un repositorio por servicio: el diff se calcula dentro de WSL para cada
  repositorio, en lugar de fallar con `not a git repository`.

## Instalacion

Como plugin del perfil de DSH (perfil `desktop` por defecto):

```bash
dsh plugin --profile desktop add https://github.com/jcabreraSerrao/dsh-wsl-es/archive/refs/heads/master.tar.gz
```

En Windows, `pnpm` no trae `git`, por eso se instala desde el tarball y no con el
especificador `github:`. Si `pnpm` reutiliza una version antiga del tarball, borra la
entrada `dsh-wsl-es` de `pnpm-lock.yaml` en el perfil y vuelve a ejecutar el comando.

Despues hay que **reiniciar DSH** para que el host y el cliente carguen el plugin.

El repositorio debe ser publico para que la instalacion por URL de GitHub funcione sin
credenciales. Si prefieres instalarlo desde una copia local:

```bash
dsh plugin --profile desktop add file:/ruta/al/dsh-wsl-es
```

## Requisitos

- Windows 11 con WSL2 y una distribucion Linux instalada (probado en Debian).
- Node 22+ dentro de la distribucion (por ejemplo con `mise`).
- Permisos `sudo` sin contrasena para `apt-get`, `apt`, `useradd` y `passwd` en
  `/etc/sudoers.d/dsh-wsl` (el plugin los necesita para instalar dependencias y crear el
  usuario de trabajo).

## Creditos

Proyecto original: [ChronosSun/dsh-wsl](https://github.com/ChronosSun/dsh-wsl) - MIT.
Este fork traduce la interfaz al espanol y corrige el manejo de rutas de WSL.