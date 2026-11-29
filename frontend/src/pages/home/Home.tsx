import { Link, Navigate } from "react-router";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  ActivityIcon,
  BellRingIcon,
  ClockIcon,
  GlobeIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
} from "lucide-react";

const LandingPage = () => {
  const features = [
    {
      icon: ClockIcon,
      title: "Automated Uptime Checks",
      description:
        "Monitor HTTP/HTTPS endpoints with configurable check intervals, timeouts, and retry thresholds.",
    },
    {
      icon: BellRingIcon,
      title: "Instant Downtime & Recovery Alerts",
      description:
        "Get notified immediately via email or webhooks when an endpoint goes down or recovers.",
    },
    {
      icon: ActivityIcon,
      title: "Latency Charts & Incident Logs",
      description:
        "Track response time trends, inspect check history, and export clean PDF reports anytime.",
    },
    {
      icon: GlobeIcon,
      title: "Shareable Public Status Pages",
      description:
        "Give users and stakeholders a real-time view of monitor heartbeats and recent incidents.",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-5 py-6 sm:py-10">
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/35 px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <ShieldCheckIcon className="size-3.5" />
            Real-Time API &amp; Website Uptime Monitoring
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-5xl">
            Catch downtime before your users do.
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            UpCheck continuously checks your APIs and web services, tracks
            response latency, records incidents, and sends alerts the moment
            something breaks.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link to="/account/create">
                Get Started Free
                <ArrowRightIcon className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-zinc-800 bg-zinc-950/60"
            >
              <Link to="/account/login">Sign In</Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="lg"
              className="text-zinc-300 hover:text-zinc-100"
            >
              <Link to="/plans">View Plans</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2Icon className="size-3.5 text-emerald-400" />
              Free plan included on signup
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2Icon className="size-3.5 text-emerald-400" />
              Email &amp; Webhook alerts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2Icon className="size-3.5 text-emerald-400" />
              PDF log &amp; receipt exports
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-100 sm:text-2xl">
              Everything you need for reliable monitoring
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Built for developers and teams who care about uptime and fast
              incident response.
            </p>
          </div>
          <Link
            to="/monitors"
            className="text-xs font-medium text-emerald-400 hover:underline"
          >
            Go to Monitors →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-5 transition-colors hover:border-zinc-700"
            >
              <div className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <Icon className="size-4" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-zinc-100">
                {title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-6 sm:flex-row sm:p-8">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-lg font-bold text-zinc-100">
            Ready to monitor your first endpoint?
          </h3>
          <p className="text-xs text-zinc-400 sm:text-sm">
            Create a free account in seconds and start tracking uptime right
            away.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild>
            <Link to="/account/create">Create Free Account</Link>
          </Button>
          <Button asChild variant="outline" className="border-zinc-800">
            <Link to="/account/login">Login</Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

const Home = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-zinc-500">
        Loading...
      </div>
    );
  }

  if (user) {
    return <Navigate to="/monitors" replace />;
  }

  return <LandingPage />;
};

export default Home;
