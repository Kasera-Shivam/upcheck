import React from "react";
import { Link } from "react-router";
import { useForm, Controller } from "react-hook-form";
import {
  CreateAccountSchema,
  type CreateAccountSchema as CreateValues,
} from "@/validations/auth.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useCreateAccount,
  useResendOtp,
  useVerifyAccount,
} from "@/hooks/auth";
import { cn } from "@/lib/utils";
import { MailIcon, LockIcon, UserIcon, KeyRoundIcon } from "lucide-react";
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

const CreateAccount = () => {
  const [pendingEmail, setPendingEmail] = React.useState<string | null>(null);
  const [otp, setOtp] = React.useState("");

  const createMutation = useCreateAccount();
  const verifyMutation = useVerifyAccount();
  const resendMutation = useResendOtp();

  const form = useForm<CreateValues>({
    resolver: zodResolver(CreateAccountSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });

  const handleCreate = (values: CreateValues) => {
    createMutation.mutate(values, {
      onSuccess: () => setPendingEmail(values.email),
    });
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEmail || otp.trim().length !== 6) return;
    verifyMutation.mutate({ email: pendingEmail, otp: otp.trim() });
  };

  return (
    <Card className="mt-12 h-fit w-sm max-w-sm">
      <div className="text-center">
        <Logo className="justify-center uppercase" />
      </div>

      {!pendingEmail ? (
        <>
          <CardHeader>
            <CardTitle>Create an account</CardTitle>
            <CardDescription>
              Start monitoring your endpoints in seconds
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleCreate)}>
              <FieldGroup className="gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <Controller
                    name="firstName"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel htmlFor={field.name}>First name</FieldLabel>
                        <FieldContent>
                          <InputGroup>
                            <InputGroupAddon>
                              <UserIcon />
                            </InputGroupAddon>
                            <InputGroupInput
                              id={field.name}
                              placeholder="Shivam"
                              disabled={createMutation.isPending}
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
                    name="lastName"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel htmlFor={field.name}>Last name</FieldLabel>
                        <FieldContent>
                          <InputGroup>
                            <InputGroupInput
                              id={field.name}
                              placeholder="Kasera"
                              disabled={createMutation.isPending}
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
                </div>

                <Controller
                  name="email"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel
                        htmlFor={field.name}
                        className={cn({
                          "text-destructive": fieldState.invalid,
                        })}
                      >
                        Email
                      </FieldLabel>
                      <FieldContent>
                        <InputGroup>
                          <InputGroupAddon>
                            <MailIcon />
                          </InputGroupAddon>
                          <InputGroupInput
                            id={field.name}
                            type="email"
                            placeholder="you@example.com"
                            disabled={createMutation.isPending}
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
                  name="password"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel
                        htmlFor={field.name}
                        className={cn({
                          "text-destructive": fieldState.invalid,
                        })}
                      >
                        Password
                      </FieldLabel>
                      <FieldContent>
                        <InputGroup>
                          <InputGroupAddon>
                            <LockIcon />
                          </InputGroupAddon>
                          <InputGroupInput
                            id={field.name}
                            type="password"
                            placeholder="Min 8 characters"
                            disabled={createMutation.isPending}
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

                <Field className="mt-3 flex flex-col space-y-4">
                  <Button
                    type="submit"
                    loading={createMutation.isPending}
                    size="lg"
                  >
                    Create Account
                  </Button>
                  <p className="text-muted-foreground text-center text-sm">
                    Already have an account?
                    <Link
                      to="/account/login"
                      className="ml-1 hover:font-semibold hover:text-white hover:underline"
                    >
                      Login
                    </Link>
                  </p>
                </Field>
              </FieldGroup>
            </form>
          </CardContent>
        </>
      ) : (
        <>
          <CardHeader>
            <CardTitle>Verify your email</CardTitle>
            <CardDescription>
              Enter the 6-digit OTP sent to{" "}
              <strong className="text-zinc-200">{pendingEmail}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerify} className="space-y-4">
              <Field>
                <FieldLabel htmlFor="otp">6-Digit OTP</FieldLabel>
                <FieldContent>
                  <InputGroup>
                    <InputGroupAddon>
                      <KeyRoundIcon />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="otp"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      className="font-mono tracking-widest"
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      disabled={verifyMutation.isPending}
                    />
                  </InputGroup>
                </FieldContent>
              </Field>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={otp.length !== 6}
                loading={verifyMutation.isPending}
              >
                Verify &amp; Continue
              </Button>

              <div className="flex items-center justify-between text-xs text-zinc-400">
                <button
                  type="button"
                  onClick={() => setPendingEmail(null)}
                  className="hover:text-zinc-200 hover:underline"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={resendMutation.isPending}
                  onClick={() => resendMutation.mutate({ email: pendingEmail })}
                  className="hover:text-zinc-200 hover:underline"
                >
                  {resendMutation.isPending ? "Sending..." : "Resend OTP"}
                </button>
              </div>
            </form>
          </CardContent>
        </>
      )}
    </Card>
  );
};

export default CreateAccount;
