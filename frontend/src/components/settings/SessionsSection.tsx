import { LaptopIcon, SmartphoneIcon, Loader2Icon } from "lucide-react";
import { useRevokeSessions, useSecurityOverview } from "@/hooks/account";
import { formatDateTime } from "@/lib/date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import SettingsCard from "./SettingsCard";

const parseDeviceLabel = (ua?: string | null) => {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "OS";
  return `${browser} on ${os}`;
};

const SessionsSection = () => {
  const { data, isLoading, isError } = useSecurityOverview();
  const revoke = useRevokeSessions();
  const sessions = data?.sessions ?? [];
  const hasOthers = sessions.length > 1;

  return (
    <SettingsCard
      title="Active sessions"
      description="Devices currently signed into your UpCheck account."
      action={
        hasOthers && (
          <Button
            variant="outline"
            size="sm"
            loading={revoke.isPending}
            onClick={() => revoke.mutate({ allOther: true })}
          >
            Sign out all others
          </Button>
        )
      }
    >
      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2Icon className="size-5 animate-spin text-zinc-500" />
        </div>
      ) : isError ? (
        <p className="text-destructive text-sm">
          Failed to load active sessions.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-800/60 overflow-hidden rounded-lg border border-zinc-800/80">
          {sessions.map((session) => {
            const label = parseDeviceLabel(session.userAgent);
            const isMobile = /Android|iOS/.test(label);
            const Icon = isMobile ? SmartphoneIcon : LaptopIcon;

            return (
              <li
                key={session.id}
                className="flex items-center gap-3 px-4 py-3"
              >
                <Icon className="size-5 shrink-0 text-zinc-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-zinc-200">
                      {label}
                    </span>
                    {session.isCurrent && (
                      <Badge
                        variant="secondary"
                        className="border border-emerald-500/20 bg-emerald-500/10 text-xs font-normal text-emerald-400"
                      >
                        This device
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500">
                    {session.ipAddress ? `${session.ipAddress} · ` : ""}
                    Signed in {formatDateTime(session.createdAt)}
                  </p>
                </div>
                {!session.isCurrent && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate({ sessionId: session.id })}
                  >
                    Revoke
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </SettingsCard>
  );
};

export default SessionsSection;
