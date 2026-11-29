import { Link } from "react-router";
import { useForm, Controller } from "react-hook-form";
import { EmailSchema, type EmailSchema as EmailValues } from "@/validations/auth.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForgotPassword } from "@/hooks/auth";
import { MailIcon, ArrowLeftIcon } from "lucide-react";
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

const ForgotPassword = () => {
  const { isPending, mutate } = useForgotPassword();

  const form = useForm<EmailValues>({
    resolver: zodResolver(EmailSchema),
    defaultValues: { email: "" },
  });

  return (
    <Card className="mt-14 h-fit w-sm max-w-sm">
      <div className="text-center">
        <Logo className="justify-center uppercase" />
      </div>
      <CardHeader>
        <CardTitle>Forgot password?</CardTitle>
        <CardDescription>
          Enter your email and we&apos;ll send you a password reset link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit((values) => mutate(values))}>
          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupAddon>
                        <MailIcon />
                      </InputGroupAddon>
                      <InputGroupInput
                        id={field.name}
                        type="email"
                        placeholder="you@example.com"
                        disabled={isPending}
                        {...field}
                      />
                    </InputGroup>
                  </FieldContent>
                  {fieldState.error && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <Button type="submit" size="lg" loading={isPending}>
              Send Reset Link
            </Button>

            <Link
              to="/account/login"
              className="text-muted-foreground inline-flex items-center justify-center gap-1.5 text-sm hover:text-zinc-100"
            >
              <ArrowLeftIcon className="size-3.5" />
              Back to login
            </Link>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
};

export default ForgotPassword;
