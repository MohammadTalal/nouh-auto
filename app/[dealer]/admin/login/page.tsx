import { LoginForm } from "@/components/admin/LoginForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { login } from "../actions";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <LoginForm action={login} />
        </CardContent>
      </Card>
    </main>
  );
}
