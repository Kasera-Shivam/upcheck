import React from "react";
import type { Monitor } from "@/@types";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  MonitorFormSchema,
  type MonitorFormInput,
  type MonitorFormOutput,
} from "@/validations/monitor.validation";
import { useCreateMonitor, useUpdateMonitor } from "@/hooks/monitor";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "./ui/field";
import { InputGroup, InputGroupInput } from "./ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Button } from "./ui/button";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  monitor?: Monitor | null;
};

const MonitorFormDialog = ({ open, onOpenChange, monitor }: Props) => {
  const { user } = useAuth();
  const isEdit = Boolean(monitor);
  const createMutation = useCreateMonitor();
  const updateMutation = useUpdateMonitor(monitor?.id ?? "");
  const isPending = createMutation.isPending || updateMutation.isPending;

  const minInterval = user?.plan?.minIntervalMinutes ?? 5;
  const webhookAllowed = user?.plan?.webhookAlertsEnabled ?? false;

  const form = useForm<MonitorFormInput, unknown, MonitorFormOutput>({
    resolver: zodResolver(MonitorFormSchema),
    defaultValues: {
      name: monitor?.name ?? "",
      url: monitor?.url ?? "",
      method: monitor?.method ?? "GET",
      intervalMinutes: monitor?.intervalMinutes ?? Math.max(5, minInterval),
      timeoutSeconds: monitor?.timeoutSeconds ?? 10,
      failureThreshold: monitor?.failureThreshold ?? 2,
      alertEmail: monitor?.alertEmail ?? user?.email ?? "",
      webhookUrl: monitor?.webhookUrl ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        name: monitor?.name ?? "",
        url: monitor?.url ?? "",
        method: monitor?.method ?? "GET",
        intervalMinutes: monitor?.intervalMinutes ?? Math.max(5, minInterval),
        timeoutSeconds: monitor?.timeoutSeconds ?? 10,
        failureThreshold: monitor?.failureThreshold ?? 2,
        alertEmail: monitor?.alertEmail ?? user?.email ?? "",
        webhookUrl: monitor?.webhookUrl ?? "",
      });
    }
  }, [open, monitor, minInterval, user?.email, form]);

  const onSubmit = (values: MonitorFormOutput) => {
    if (isEdit && monitor) {
      updateMutation.mutate(values, {
        onSuccess: () => onOpenChange(false),
      });
    } else {
      createMutation.mutate(values, {
        onSuccess: () => onOpenChange(false),
      });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !isPending && onOpenChange(next)}
    >
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Monitor" : "Create Monitor"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update endpoint check configuration and alerting rules."
              : "Configure an HTTP/HTTPS endpoint to continuously monitor uptime."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-1">
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field
                    className="sm:col-span-2"
                    data-invalid={Boolean(fieldState.error)}
                  >
                    <FieldLabel
                      className={fieldState.invalid ? "text-destructive" : ""}
                      htmlFor={field.name}
                    >
                      Friendly Name
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className="border-zinc-800 bg-zinc-900/60">
                        <InputGroupInput
                          id={field.name}
                          placeholder="Production API"
                          disabled={isPending}
                          aria-invalid={fieldState.invalid}
                          className="border-zinc-800 bg-zinc-900/60"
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
                name="method"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Method</FieldLabel>
                    <FieldContent>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isPending}
                      >
                        <SelectTrigger className="h-10! w-full border-zinc-800 bg-zinc-900/60">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="border-zinc-800 bg-zinc-950">
                          <SelectItem value="GET">GET</SelectItem>
                          <SelectItem value="POST">POST</SelectItem>
                          <SelectItem value="HEAD">HEAD</SelectItem>
                        </SelectContent>
                      </Select>
                    </FieldContent>
                  </Field>
                )}
              />
            </div>

            <Controller
              name="url"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={Boolean(fieldState.error)}>
                  <FieldLabel
                    className={fieldState.invalid ? "text-destructive" : ""}
                    htmlFor={field.name}
                  >
                    Target URL
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup className="border-zinc-800 bg-zinc-900/60">
                      <InputGroupInput
                        id={field.name}
                        type="url"
                        placeholder="https://api.example.com/health"
                        disabled={isPending}
                        aria-invalid={fieldState.invalid}
                        className="border-zinc-800 bg-zinc-900/60"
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

            <div className="grid grid-cols-3 gap-3">
              <Controller
                name="intervalMinutes"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel
                      className={fieldState.invalid ? "text-destructive" : ""}
                      htmlFor={field.name}
                    >
                      Interval (approx min)
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className="border-zinc-800 bg-zinc-900/60">
                        <InputGroupInput
                          id={field.name}
                          type="number"
                          min={minInterval}
                          max={60}
                          disabled={isPending}
                          aria-invalid={fieldState.invalid}
                          className="border-zinc-800 bg-zinc-900/60"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={
                            (field.value as string | number | undefined) ?? ""
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            field.onChange(val === "" ? "" : Number(val));
                          }}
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
                name="timeoutSeconds"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel
                      className={fieldState.invalid ? "text-destructive" : ""}
                      htmlFor={field.name}
                    >
                      Timeout (s)
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className="border-zinc-800 bg-zinc-900/60">
                        <InputGroupInput
                          id={field.name}
                          type="number"
                          min={3}
                          max={30}
                          disabled={isPending}
                          aria-invalid={fieldState.invalid}
                          className="border-zinc-800 bg-zinc-900/60"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={
                            (field.value as string | number | undefined) ?? ""
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            field.onChange(val === "" ? "" : Number(val));
                          }}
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
                name="failureThreshold"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel
                      className={fieldState.invalid ? "text-destructive" : ""}
                      htmlFor={field.name}
                    >
                      Retries
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className="border-zinc-800 bg-zinc-900/60">
                        <InputGroupInput
                          id={field.name}
                          type="number"
                          min={1}
                          max={10}
                          disabled={isPending}
                          aria-invalid={fieldState.invalid}
                          className="border-zinc-800 bg-zinc-900/60"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={
                            (field.value as string | number | undefined) ?? ""
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            field.onChange(val === "" ? "" : Number(val));
                          }}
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
              name="alertEmail"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel
                    className={fieldState.invalid ? "text-destructive" : ""}
                    htmlFor={field.name}
                  >
                    Alert Email
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup className="border-zinc-800 bg-zinc-900/60">
                      <InputGroupInput
                        id={field.name}
                        type="email"
                        placeholder="alerts@example.com"
                        disabled={isPending}
                        className="border-zinc-800 bg-zinc-900/60"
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
              name="webhookUrl"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <div className="flex items-center justify-between">
                    <FieldLabel
                      className={fieldState.invalid ? "text-destructive" : ""}
                      htmlFor={field.name}
                    >
                      Webhook URL (Optional)
                    </FieldLabel>
                    {!webhookAllowed && (
                      <span className="text-[11px] text-amber-400">
                        Upgrade plan to unlock
                      </span>
                    )}
                  </div>
                  <FieldContent>
                    <InputGroup className="border-zinc-800 bg-zinc-900/60">
                      <InputGroupInput
                        id={field.name}
                        type="url"
                        placeholder="https://hooks.slack.com/services/..."
                        disabled={isPending || !webhookAllowed}
                        aria-invalid={fieldState.invalid}
                        className="border-zinc-800 bg-zinc-900/60"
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

            <div className="mt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
                className="border-zinc-800"
              >
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {isEdit ? "Save Changes" : "Create Monitor"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default MonitorFormDialog;
