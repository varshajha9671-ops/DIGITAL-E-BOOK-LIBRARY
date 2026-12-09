'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
export async function setLang(form: FormData) {
  const v = form.get('lang') === 'hi' ? 'hi' : 'en';
  cookies().set('lang', v, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  revalidatePath('/', 'layout');
}
