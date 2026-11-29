import { Loader2Icon } from "lucide-react";

const Loader = () => (
  <div className="flex h-screen w-screen items-center justify-center">
    <Loader2Icon className="size-7 animate-spin text-zinc-400" />
  </div>
);

export default Loader;
