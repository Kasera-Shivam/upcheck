import React from "react";
import { useNavigate } from "react-router";
import { adminLoginApi } from "@/api/admin";
import { useAdmin } from "@/context/AdminContext";
import { getErrorMessage } from "@/lib/error";
import Logo from "@/components/Logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldContent, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Button } from "@/components/ui/button";
import { LockIcon, MailIcon, ShieldAlertIcon } from "lucide-react";
import { toast } from "sonner";

const AdminLogin = () => {
  const navigate = useNavigate();
  const { admin, loading, setAdmin } = useAdmin();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!loading && admin) {
      navigate("/admin", { replace: true });
    }
  }, [loading, admin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await adminLoginApi({ email, password });
      setAdmin(res.data.admin);
      toast.success(res.message);
      navigate("/admin", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Admin login failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4">
      <Card className="h-fit w-sm max-w-sm border-zinc-800 bg-zinc-950">
        <div className="text-center">
          <Logo className="justify-center uppercase" />
        </div>
        <CardHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
            <ShieldAlertIcon className="size-3" />
            Restricted Admin Console
          </div>
          <CardTitle>Admin Sign In</CardTitle>
          <CardDescription>
            Sign in with your administrator credentials.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="admin-email">Admin Email</FieldLabel>
                <FieldContent>
                  <InputGroup className="border-zinc-800 bg-zinc-900/60">
                    <InputGroupAddon>
                      <MailIcon className="size-4" />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="admin-email"
                      type="email"
                      required
                      placeholder="admin@upcheck.local"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={submitting}
                    />
                  </InputGroup>
                </FieldContent>
              </Field>

              <Field>
                <FieldLabel htmlFor="admin-password">Password</FieldLabel>
                <FieldContent>
                  <InputGroup className="border-zinc-800 bg-zinc-900/60">
                    <InputGroupAddon>
                      <LockIcon className="size-4" />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="admin-password"
                      type="password"
                      required
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={submitting}
                    />
                  </InputGroup>
                </FieldContent>
              </Field>

              <Button type="submit" size="lg" loading={submitting} className="mt-2">
                Sign In to Admin Panel
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminLogin;
