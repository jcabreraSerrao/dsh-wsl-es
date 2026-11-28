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
| Codigo funcional | - | Sin cambios |

El paquete se renombro a `dsh-wsl-es` para no colisionar con el original en npm.

## Instalacion

Como plugin del perfil de DSH (perfil `desktop` por defecto):

```bash
dsh plugin --profile desktop add github:jcabreraSerrao/dsh-wsl-es
```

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
Este fork solo cambia los textos de la interfaz.