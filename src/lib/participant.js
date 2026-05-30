const KEY = 'livepoll_participant_id';

export function getParticipantId() {
  if (typeof localStorage === 'undefined') return null;
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function clearParticipantId() {
  localStorage.removeItem(KEY);
}
