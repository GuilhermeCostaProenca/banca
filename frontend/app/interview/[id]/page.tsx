import { Interview } from "@/components/Interview";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Interview id={id} />;
}
