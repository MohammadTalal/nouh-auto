import { ResetPasswordForm } from "@/components/admin/ResetPasswordForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { completePasswordReset, requestPasswordReset } from "../actions";

export default function ResetPasswordPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Reset your password</CardTitle>
        </CardHeader>
        <CardContent>
          <ResetPasswordForm
            requestAction={requestPasswordReset}
            completeAction={completePasswordReset}
          />
        </CardContent>
      </Card>
    </main>
  );
}
