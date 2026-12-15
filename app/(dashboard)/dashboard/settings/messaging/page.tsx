import { SmsPractice } from "@/components/messaging/sms-practice";
import { ManagedMessagingSetup } from "@/components/messaging/managed-setup";
import { managedSetupAllowed } from "@/lib/messaging/setup-access";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
export default async function MessagingSetupPage() {
  const {userId}=await auth();
  if(!userId)redirect("/sign-in");
  if(!managedSetupAllowed(userId)) return (
    <main className="mx-auto max-w-2xl space-y-4 p-5">
      <h1 className="text-2xl font-semibold">SMS practice</h1>
      <p>Live sender setup is unavailable for this workspace. You can still try a sample conversation.</p>
      <SmsPractice />
    </main>
  );
  return <ManagedMessagingSetup />;
}
