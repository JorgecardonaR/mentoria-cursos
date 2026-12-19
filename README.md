# Mentoría Cursos — Catálogo Oficial (Fábrica Dual Gemini + Claude)

Repositorio dedicado de cursos y manuales verificados que consume automáticamente la app **Mentoría** (`JorgecardonaR/mentoria-libros`).

## Flujo exacto (Cero créditos de Antigravity · Sin Render)

```text
[1. GEMINI]  Analiza video YouTube / PDF / EPUB  →  Borrador JSON
      ↓
[2. CLAUDE]  Audita, corrige y endurece rigor    →  Archivo FINAL <slug>.json
      ↓
[3. GITHUB]  Subes <slug>.json a catalog/cursos/ →  GitHub actualiza index.json SOLO
      ↓
[4. MENTORÍA] Tocas "Actualizar cursos"          →  Listo en tu Fold y Tab S10+
```

### Paso 1 — Gemini (Generador)
- Usa las instrucciones de [`prompts/01_GEMINI_GENERADOR.md`](prompts/01_GEMINI_GENERADOR.md) en [gemini.google.com](https://gemini.google.com) o [aistudio.google.com](https://aistudio.google.com).
- Pega el enlace de YouTube (3–7h) o adjunta tu PDF/EPUB.
- Copia el borrador JSON que te entrega Gemini.

### Paso 2 — Claude (Auditor Independiente y Editor Final)
- Usa las instrucciones de [`prompts/02_CLAUDE_AUDITOR.md`](prompts/02_CLAUDE_AUDITOR.md) en **General → Instrucciones del proyecto** en tu Proyecto de Claude.
- Pega el borrador de Gemini (y adjunta el PDF/EPUB si aplica).
- Descarga el archivo final `<slug>.json`.

### Paso 3 — Subir a GitHub (solo 1 archivo)
1. Abre la carpeta [`catalog/cursos/`](catalog/cursos/) en este repositorio.
2. Toca **Add file → Upload files** y sube tu `<slug>.json`.
3. Toca **Commit changes**.
4. **No edites `catalog/index.json`**: la GitHub Action [`update-catalog-index.yml`](.github/workflows/update-catalog-index.yml) lo reconstruye y valida sola en unos segundos.

### Paso 4 — Sincronizar en Mentoría
- Abre **Mentoría** en tu Galaxy Z Fold o Galaxy Tab S10+ y toca **Actualizar cursos**.
- Si estás conectado con Google Firestore, tu progreso, Bóveda y notas S Pen se sincronizan automáticamente entre ambos dispositivos.
