import { getAdmin } from '@/lib/admin';
import UploadForm from '@/components/UploadForm';
export const dynamic = 'force-dynamic';
export default async function Upload() {
  const { sb } = await getAdmin();
  const { data: cats } = await sb.from('categories').select('id,name_en').order('sort_order');
  const { data: subs } = await sb.from('subcategories').select('id,name_en,categories(name_en)').order('sort_order');
  const { data: authors } = await sb.from('authors').select('id,name_en,name_hi').order('name_en');
  return (<div><h1 className="text-3xl font-bold mb-6">Upload a book</h1><UploadForm subs={subs || []} cats={cats || []} authors={authors || []} /></div>);
}
