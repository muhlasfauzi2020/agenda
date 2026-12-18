import AppLayout from "@/components/layout/AppLayout";

export const preferredRegion = "sin1";

export default function MainGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppLayout>{children}</AppLayout>;
}
