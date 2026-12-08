import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve(process.env.MANIFEST_PATH || 'manifest.json');

function requireString(obj, key) {
    const value = typeof obj[key] === 'string' ? obj[key].trim() : '';
    if (!value) {
        throw new Error(`Missing required field: ${key}`);
    }
    return value;
}

function parseVersionParts(version) {
    if (!/^\d+(?:\.\d+){1,3}$/.test(version)) {
        throw new Error(`Invalid version format: ${version}`);
    }
    const parts = version.split('.').map(Number);
    while (parts.length < 4) {
        parts.push(0);
    }
    return parts;
}

function normalizeVersion(version) {
    return parseVersionParts(version).join('.');
}

function compareVersionsDesc(a, b) {
    const partsA = parseVersionParts(a.version);
    const partsB = parseVersionParts(b.version);
    for (let i = 0; i < 4; i++) {
        if (partsA[i] !== partsB[i]) {
            return partsB[i] - partsA[i];
        }
    }
    return 0;
}

function loadPayload() {
    if (process.env.PAYLOAD_JSON) {
        const parsed = JSON.parse(process.env.PAYLOAD_JSON);
        if (parsed && typeof parsed === 'object' && (parsed.plugin || parsed.release)) {
            return {
                ...(parsed.plugin || {}),
                ...(parsed.release || {})
            };
        }
        return parsed;
    }

    return {
        guid: process.env.PLUGIN_GUID,
        name: process.env.PLUGIN_NAME,
        overview: process.env.PLUGIN_OVERVIEW,
        description: process.env.PLUGIN_DESCRIPTION,
        owner: process.env.PLUGIN_OWNER,
        category: process.env.PLUGIN_CATEGORY,
        imageUrl: process.env.PLUGIN_IMAGE_URL || undefined,
        version: process.env.PLUGIN_VERSION,
        targetAbi: process.env.PLUGIN_TARGET_ABI,
        sourceUrl: process.env.PLUGIN_SOURCE_URL,
        checksum: process.env.PLUGIN_CHECKSUM,
        changelog: process.env.PLUGIN_CHANGELOG || '',
        timestamp: process.env.PLUGIN_TIMESTAMP || ''
    };
}

const payload = loadPayload();

const guid = requireString(payload, 'guid').toLowerCase();
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(guid)) {
    throw new Error(`Invalid plugin GUID: ${guid}`);
}

const name = requireString(payload, 'name');
const overview = requireString(payload, 'overview');
const description = requireString(payload, 'description');
const owner = requireString(payload, 'owner');
const category = requireString(payload, 'category');
const version = normalizeVersion(requireString(payload, 'version'));
const targetAbi = normalizeVersion(requireString(payload, 'targetAbi'));
const sourceUrl = requireString(payload, 'sourceUrl');
if (!/^https:\/\/\S+$/.test(sourceUrl)) {
    throw new Error(`sourceUrl must be an HTTPS URL: ${sourceUrl}`);
}

const checksum = requireString(payload, 'checksum').toLowerCase();
if (!/^[0-9a-f]{32}$/.test(checksum)) {
    throw new Error(`checksum must be a 32-character MD5 hex string: ${checksum}`);
}

const imageUrl = typeof payload.imageUrl === 'string' && payload.imageUrl.trim()
    ? payload.imageUrl.trim()
    : undefined;
if (imageUrl && !/^https:\/\/\S+$/.test(imageUrl)) {
    throw new Error(`imageUrl must be an HTTPS URL: ${imageUrl}`);
}

const changelog = typeof payload.changelog === 'string' ? payload.changelog.trim() : '';
const rawTimestamp = typeof payload.timestamp === 'string' ? payload.timestamp.trim() : '';
const timestamp = rawTimestamp || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : [];

if (!Array.isArray(manifest)) {
    throw new Error('manifest.json must contain a top-level JSON array.');
}

const versionEntry = {
    version,
    changelog,
    targetAbi,
    sourceUrl,
    checksum,
    timestamp
};

let plugin = manifest.find(entry => typeof entry.guid === 'string' && entry.guid.toLowerCase() === guid);
if (!plugin) {
    plugin = {
        guid,
        name,
        description,
        overview,
        owner,
        category,
        ...(imageUrl ? { imageUrl } : {}),
        versions: []
    };
    manifest.push(plugin);
} else {
    plugin.guid = guid;
    plugin.name = name;
    plugin.description = description;
    plugin.overview = overview;
    plugin.owner = owner;
    plugin.category = category;
    if (imageUrl) {
        plugin.imageUrl = imageUrl;
    }
    if (!Array.isArray(plugin.versions)) {
        plugin.versions = [];
    }
}

plugin.versions = plugin.versions.filter(entry => normalizeVersion(entry.version) !== version);
plugin.versions.push(versionEntry);
plugin.versions.sort(compareVersionsDesc);

manifest.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'en'));

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`Updated ${manifestPath}: ${name} ${version} (targetAbi ${targetAbi})`);
