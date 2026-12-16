const getStorageKey = (userId: string) => `zola_saved_posts_${userId}`;

export function getSavedPostIds(userId?: string | null): string[] {
  if (!userId || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function isPostSaved(userId: string | null | undefined, postId: string): boolean {
  return getSavedPostIds(userId).includes(postId);
}

export function toggleSavedPost(userId: string | null | undefined, postId: string): boolean {
  if (!userId || typeof localStorage === 'undefined') return false;
  const current = getSavedPostIds(userId);
  const exists = current.includes(postId);
  const next = exists ? current.filter((id) => id !== postId) : [postId, ...current];
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return !exists;
}
