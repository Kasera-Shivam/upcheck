import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockIcon } from "lucide-react";
import {
  ChangePasswordSchema,
  type ChangePasswordSchema as PasswordValues,
} from "@/validations/account.validation";
import { useChangePassword, useSecurityOverview } from "@/hooks/account";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import SettingsCard from "./SettingsCard";

const PasswordSection = () => {
  const { mutate, isPending } = useChangePassword();
  const { data: security } = useSecurityOverview();
  const hasCredentials = security?.providers.hasCredentials ?? true;

  const form = useForm<PasswordValues>({
    resolver: zodResolver(ChangePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (values: PasswordValues) =>
    mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      { onSuccess: () => form.reset() },
    );

  return (
    <SettingsCard
      title="Password"
      description={
        hasCredentials
          ? "Changing it signs you out of every other active session."
          : "Set a password so you can also sign in with email and password."
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          {hasCredentials && (
            <Controller
              name="currentPassword"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel
                    htmlFor={field.name}
                    className={cn({ "text-destructive": fieldState.invalid })}
                  >
                    Current password
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupAddon>
                        <LockIcon />
                      </InputGroupAddon>
                      <InputGroupInput
                        id={field.name}
                        type="password"
                        autoComplete="current-password"
                        placeholder="Current password"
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
          )}

          <Controller
            name="newPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel
                  htmlFor={field.name}
                  className={cn({ "text-destructive": fieldState.invalid })}
                >
                  New password
                </FieldLabel>
                <FieldContent>
                  <InputGroup>
                    <InputGroupAddon>
                      <LockIcon />
                    </InputGroupAddon>
                    <InputGroupInput
                      id={field.name}
                      type="password"
                      autoComplete="new-password"
                      placeholder="New password"
                      disabled={isPending}
                      {...field}
                    />
                  </InputGroup>
                </FieldContent>
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            name="confirmPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel
                  htmlFor={field.name}
                  className={cn({ "text-destructive": fieldState.invalid })}
                >
                  Confirm new password
                </FieldLabel>
                <FieldContent>
                  <InputGroup>
                    <InputGroupAddon>
                      <LockIcon />
                    </InputGroupAddon>
                    <InputGroupInput
                      id={field.name}
                      type="password"
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      disabled={isPending}
                      {...field}
                    />
                  </InputGroup>
                </FieldContent>
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <div>
            <Button type="submit" loading={isPending}>
              {hasCredentials ? "Change password" : "Create password"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </SettingsCard>
  );
};

export default PasswordSection;
