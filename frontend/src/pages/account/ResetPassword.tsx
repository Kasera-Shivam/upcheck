import { Link, useSearchParams } from "react-router";
import { useForm, Controller } from "react-hook-form";
import {
  ResetPasswordSchema,
  type ResetPasswordSchema as ResetValues,
} from "@/validations/auth.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useResetPassword } from "@/hooks/auth";
import { LockIcon } from "lucide-react";
import Logo from "@/components/Logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Button } from "@/components/ui/button";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { isPending, mutate } = useResetPassword();

  const form = useForm<ResetValues>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  const handleSubmit = (values: ResetValues) => {
    mutate({ token: values.token, password: values.password });
  };

  return (
    <Card className="mt-14 h-fit w-sm max-w-sm">
      <div className="text-center">
        <Logo className="justify-center uppercase" />
      </div>
      <CardHeader>
        <CardTitle>Set a new password</CardTitle>
        <CardDescription>
          Choose a strong password for your UpCheck account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!token ? (
          <div className="space-y-4 text-center text-sm text-rose-400">
            <p>Missing or invalid password reset token.</p>
            <Link
              to="/account/password/forgot"
              className="text-zinc-300 underline"
            >
              Request a new reset link
            </Link>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <FieldGroup>
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>New Password</FieldLabel>
                    <FieldContent>
                      <InputGroup>
                        <InputGroupAddon>
                          <LockIcon />
                        </InputGroupAddon>
                        <InputGroupInput
                          id={field.name}
                          type="password"
                          placeholder="Min 8 characters"
                          disabled={isPending}
                          {...field}
                        />
                      </InputGroup>
                    </FieldContent>
                    {fieldState.error && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="confirmPassword"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      Confirm Password
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup>
                        <InputGroupAddon>
                          <LockIcon />
                        </InputGroupAddon>
                        <InputGroupInput
                          id={field.name}
                          type="password"
                          placeholder="Repeat password"
                          disabled={isPending}
                          {...field}
                        />
                      </InputGroup>
                    </FieldContent>
                    {fieldState.error && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Button type="submit" size="lg" loading={isPending}>
                Reset Password
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default ResetPassword;
