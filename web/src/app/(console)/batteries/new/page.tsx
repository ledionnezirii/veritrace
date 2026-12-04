import { RegisterForm } from "@/components/forms";
import { Card, CardHeader } from "@/components/ui";
import { currentOrg } from "@/lib/server";

export default async function NewBattery() {
  const org = await currentOrg();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="wide text-[1.75rem] font-extrabold leading-tight tracking-tight">Register a new battery</h1>
        <p className="mt-1 text-ink-2">
          Creates the battery&apos;s digital identity and registers its first passport version as a TAR in the Compellio Registry.
        </p>
      </div>
      <Card>
        <CardHeader title="Manufacturing record" hint={`Issued by ${org.name}`} />
        <div className="p-5">
          {org.role === "manufacturer" ? (
            <RegisterForm />
          ) : (
            <p className="text-muted">Only a battery manufacturer can register a new battery. Switch to Demo Cells GmbH in the header.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
