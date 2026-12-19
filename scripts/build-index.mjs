import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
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
  const explicit =
    data?.sourceMeta?.format ??
    data?.source?.format ??
    '';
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

function main() {
  fs.mkdirSync(CURSOS_DIR, { recursive: true });
  const files = fs
    .readdirSync(CURSOS_DIR)
    .filter((name) => name.toLowerCase().endsWith('.json'))
    .sort();

  const courses = [];
  for (const fileName of files) {
    const fullPath = path.join(CURSOS_DIR, fileName);
    const stat = fs.statSync(fullPath);
    const raw = fs.readFileSync(fullPath, 'utf8');

    let parsed;
    try {
      parsed = JSON.parse(stripMarkdownFences(raw));
    } catch (err) {
      throw new Error(`JSON inválido en catalog/cursos/${fileName}: ${err.message}`);
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`El archivo catalog/cursos/${fileName} debe contener un objeto JSON.`);
    }

    const missing = REQUIRED_KEYS.filter((key) => !(key in parsed));
    if (missing.length > 0) {
      throw new Error(
        `Faltan campos obligatorios en catalog/cursos/${fileName}: ${missing.join(', ')}`,
      );
    }

    const baseId =
      typeof parsed.id === 'string' && parsed.id.trim().length >= 3
        ? parsed.id.trim()
        : slugify(parsed.title) || slugify(path.basename(fileName, '.json'));

    const updatedAt =
      typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
        ? parsed.updatedAt.trim()
        : stat.mtime.toISOString();

    courses.push({
      id: baseId,
      file: `cursos/${fileName}`,
      title: String(parsed.title).trim(),
      author: String(parsed.author).trim(),
      category: typeof parsed.category === 'string' ? parsed.category.trim() : 'General',
      version: typeof parsed.version === 'string' ? parsed.version : '1',
      updatedAt,
      sourceFormat: detectFormat(parsed),
    });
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
    updatedAt: courses.length > 0 ? courses[0].updatedAt : (prevUpdatedAt ?? new Date().toISOString()),
    courses,
  };

  fs.writeFileSync(INDEX_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`catalog/index.json actualizado con ${courses.length} cursos.`);
}

main();
