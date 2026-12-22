'use server';

import { revalidatePath } from 'next/cache';
import { clearNewsCache } from '../lib/ai-news/cached';

export async function refreshNews(): Promise<boolean> {
  const cleared = clearNewsCache();
  if (cleared) revalidatePath('/');
  return cleared;
}
