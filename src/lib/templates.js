const KEY = 'livepoll_templates';

export function getTemplates() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch { return []; }
}

export function saveTemplate(name, slides) {
  const templates = getTemplates();
  const existing = templates.findIndex(t => t.name === name);
  const entry = { name, slides, savedAt: Date.now() };
  if (existing >= 0) templates[existing] = entry;
  else templates.push(entry);
  localStorage.setItem(KEY, JSON.stringify(templates));
}

export function deleteTemplate(name) {
  const templates = getTemplates().filter(t => t.name !== name);
  localStorage.setItem(KEY, JSON.stringify(templates));
}
