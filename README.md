# Gala de Premios — Noche de Terciopelo y Oro

Aplicación web para diseñar y presentar tu propia gala de premios entre amigos, lista para desplegar en **GitHub Pages**.

## Características principales
- **Editor completo de galas:** Crea varias galas, añade y reordena categorías con nombre y frase introductoria.
- **Regla de nominados (2 a 4) y menciones honoríficas:** Cada categoría admite entre 2 y 4 nominados y permite elegir al ganador durante la creación; si necesitas más candidatos, puedes añadirlos como menciones honoríficas (con botón rápido para moverlos entre listas).
- **Fotos por enlace y música de YouTube:** Tanto los nominados como las menciones honoríficas admiten foto por URL (con vista previa en tiempo real) y un enlace opcional de YouTube con segundo de inicio, duración configurable y botón **Probar audio** antes de la gala.
- **Modo presentación cinematográfico:** Secuencia controlada manualmente (clic o teclado: `→` / `Espacio` para avanzar, `←` para retroceder, `M` para silenciar, `F` para pantalla completa, `Esc` para salir) siguiendo el orden:
  1. Portada de la gala
  2. Categoría
  3. Menciones honoríficas (una a una)
  4. Nominados (uno a uno)
  5. Pantalla de suspense con todos los nominados
  6. Revelación del ganador con confeti dorado y su música
  7. Palmarés final con todos los ganadores
- **Guardado automático local:** Todo se guarda en `localStorage` del navegador sin necesidad de cuentas ni servidor.

## Desarrollo local

```bash
npm install
npm run dev
```

## Cómo publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `GalaFinAnyo`).
2. Inicializa Git y sube este proyecto a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Primera versión de la Gala de Premios"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/GalaFinAnyo.git
   git push -u origin main
   ```
   *(La carpeta `MediaVideos/` ya está en `.gitignore` para no subir vídeos innecesarios).*
3. En GitHub, ve a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.
4. El flujo `.github/workflows/deploy.yml` compilará y publicará automáticamente tu web en `https://TU_USUARIO.github.io/GalaFinAnyo/`.
