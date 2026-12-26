import { SavedRun } from '@/components/SavedRun';

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SavedRun id={id} />;
}
