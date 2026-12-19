# Mentoría Cursos — Catálogo Oficial (Camino A: Carpeta por Libro + Sincronización Automática)

Repositorio dedicado de cursos y manuales verificados (**Gemini → Claude**) que la app **Mentoría** (`JorgecardonaR/mentoria-libros`) **descarga y actualiza automáticamente**.

## Estructura (1 carpeta por libro o video-curso)

```text
catalog/libros/<slug-del-libro>/
 ├── 01_borrador_gemini.json   ← Borrador de Gemini (la app lo ignora)
 ├── 02_auditoria_claude.md    ← Resumen de auditoría y correcciones de Claude
 └── curso_final.json          ← Versión final (GitHub la indexa y la app la descarga SOLA)
```

*(Los archivos sueltos en `catalog/cursos/*.json` siguen siendo compatibles como respaldo.)*

## Flujo semi-automático (Cero créditos de Antigravity · Sin Render)

1. **Gemini** ([`prompts/01_GEMINI_GENERADOR.md`](prompts/01_GEMINI_GENERADOR.md)):
   - Pegas el enlace de YouTube (3–7h) o subes el PDF/EPUB.
   - Gemini crea el borrador `01_borrador_gemini.json` **y te entrega el aviso + instrucción exacta para Claude** con el nombre de la carpeta del libro.
2. **Claude** ([`prompts/02_CLAUDE_AUDITOR.md`](prompts/02_CLAUDE_AUDITOR.md)):
   - Pegas el aviso de Gemini + el borrador (y el PDF/EPUB si aplica).
   - Claude audita, corrige y te entrega `02_auditoria_claude.md` y el archivo descargable **`curso_final.json`**.
3. **Subes la carpeta a GitHub** (`catalog/libros/<slug-del-libro>/`):
   - La GitHub Action [`update-catalog-index.yml`](.github/workflows/update-catalog-index.yml) detecta **`curso_final.json`** y actualiza `catalog/index.json` **sola** en segundos (ignorando borradores).
4. **Mentoría se actualiza sola**:
   - Al abrir la app, volver a ella, recuperar conexión o cada 5 minutos en segundo plano, Mentoría descarga automáticamente los cursos nuevos o actualizados desde este repositorio.
