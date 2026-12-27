import { SetupNotice } from "@/components/shared/setup-notice";

export default function SetupPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
      <SetupNotice />
    </div>
  );
}
