import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const LIBROS_DIR = path.join(ROOT_DIR, 'catalog', 'libros');
const CURSOS_DIR = path.join(ROOT_DIR, 'catalog', 'cursos');
const INDEX_PATH = path.join(ROOT_DIR, 'catalog', 'index.json');

const REQUIRED_KEYS = [
  'title',
  'author',
  'executiveThesis',
  'pedagogicalStages',
  'assessments',
];

function stripMarkdownFences(raw) {
  let text = raw.trim();
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (match && match[1]) {
    text = match[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }
  return text;
}

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function detectFormat(data) {
  const explicit = data?.sourceMeta?.format ?? data?.source?.format ?? '';
  const normalized = String(explicit).toLowerCase();
  if (['pdf', 'epub', 'txt', 'md', 'youtube'].includes(normalized)) {
    return normalized;
  }
  const sourceUrl = String(data?.sourceMeta?.sourceUrl ?? data?.source?.sourceUrl ?? '');
  if (sourceUrl.includes('youtube.com') || sourceUrl.includes('youtu.be')) {
    return 'youtube';
  }
  return 'manual';
}

const QUESTION_TYPE_SYNONYMS = {
  application_case: 'case_application',
  concept_discrimination: 'conceptual_discrimination',
};

function loadCourseEntry(fullPath, relativeFile, fallbackSlug) {
  const stat = fs.statSync(fullPath);
  const raw = fs.readFileSync(fullPath, 'utf8');

  let parsed;
  try {
    parsed = JSON.parse(stripMarkdownFences(raw));
  } catch (err) {
    throw new Error(`JSON inválido en catalog/${relativeFile}: ${err.message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`El archivo catalog/${relativeFile} debe contener un objeto JSON.`);
  }

  const missing = REQUIRED_KEYS.filter((key) => !(key in parsed));
  if (missing.length > 0) {
    throw new Error(
      `Faltan campos obligatorios en catalog/${relativeFile}: ${missing.join(', ')}`,
    );
  }

  let modified = false;
  if (Array.isArray(parsed?.assessments?.multipleChoice)) {
    for (const q of parsed.assessments.multipleChoice) {
      if (q && typeof q.questionType === 'string' && QUESTION_TYPE_SYNONYMS[q.questionType]) {
        q.questionType = QUESTION_TYPE_SYNONYMS[q.questionType];
        modified = true;
      }
    }
  }
  if (modified) {
    fs.writeFileSync(fullPath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
    console.log(`Auto-normalizado questionType en catalog/${relativeFile}.`);
  }

  const baseId =
    typeof parsed.id === 'string' && parsed.id.trim().length >= 3
      ? parsed.id.trim()
      : slugify(fallbackSlug) || slugify(parsed.title);

  const updatedAt =
    typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
      ? parsed.updatedAt.trim()
      : stat.mtime.toISOString();

  return {
    id: baseId,
    file: relativeFile,
    title: String(parsed.title).trim(),
    author: String(parsed.author).trim(),
    category: typeof parsed.category === 'string' ? parsed.category.trim() : 'General',
    version: typeof parsed.version === 'string' ? parsed.version : '1',
    updatedAt,
    sourceFormat: detectFormat(parsed),
  };
}

function main() {
  fs.mkdirSync(LIBROS_DIR, { recursive: true });
  fs.mkdirSync(CURSOS_DIR, { recursive: true });

  const courses = [];
  const seenIds = new Set();

  // 1. Primary layout: catalog/libros/<slug>/curso_final.json
  //    (Strictly ignores 01_borrador_gemini.json and any other draft files)
  const bookFolders = fs
    .readdirSync(LIBROS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const slug of bookFolders) {
    const finalPath = path.join(LIBROS_DIR, slug, 'curso_final.json');
    if (!fs.existsSync(finalPath)) continue;
    const entry = loadCourseEntry(finalPath, `libros/${slug}/curso_final.json`, slug);
    courses.push(entry);
    seenIds.add(entry.id);
  }

  // 2. Backwards-compatible fallback: catalog/cursos/*.json
  const legacyFiles = fs
    .readdirSync(CURSOS_DIR)
    .filter((name) => name.toLowerCase().endsWith('.json'))
    .sort();

  for (const fileName of legacyFiles) {
    const fullPath = path.join(CURSOS_DIR, fileName);
    const fallbackSlug = path.basename(fileName, '.json');
    const entry = loadCourseEntry(fullPath, `cursos/${fileName}`, fallbackSlug);
    if (seenIds.has(entry.id)) continue;
    courses.push(entry);
    seenIds.add(entry.id);
  }

  courses.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  let prevUpdatedAt = null;
  if (fs.existsSync(INDEX_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
      prevUpdatedAt = prev?.updatedAt ?? null;
      if (JSON.stringify(prev?.courses ?? []) === JSON.stringify(courses)) {
        console.log(`catalog/index.json ya está al día (${courses.length} cursos).`);
        return;
      }
    } catch {
      // Rebuild cleanly if previous index was unreadable
    }
  }

  const manifest = {
    version: 1,
    updatedAt:
      courses.length > 0 ? courses[0].updatedAt : (prevUpdatedAt ?? new Date().toISOString()),
    courses,
  };

  fs.writeFileSync(INDEX_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`catalog/index.json actualizado con ${courses.length} cursos.`);
}

main();
