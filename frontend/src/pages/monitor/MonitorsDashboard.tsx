import React from "react";
import { useSearchParams } from "react-router";
import { useMonitors } from "@/hooks/monitor";
import {
  MonitorFiltersSchema,
  type MonitorFiltersSchema as FilterValues,
} from "@/validations/monitor.validation";
import MonitorSummaryCards from "@/components/MonitorSummaryCards";
import MonitorTable from "@/components/MonitorTable";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  RotateCcwIcon,
} from "lucide-react";

const MonitorsDashboard = () => {
  const [params, setParams] = useSearchParams();

  const parsed = MonitorFiltersSchema.safeParse(Object.fromEntries(params));
  const filters = parsed.success ? parsed.data : MonitorFiltersSchema.parse({});

  const { data, isLoading, isError } = useMonitors(filters);

  const updateFilters = React.useCallback(
    (patch: Partial<FilterValues>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === "") next.delete(key);
            else next.set(key, String(value));
          }
          if (!("page" in patch)) next.delete("page");
          if (next.get("page") === "1") next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const totalPages = data?.pagination.totalPages ?? 1;
  const totalItems = data?.pagination.totalItems ?? 0;

  return (
    <div className="flex w-full flex-col">
      <MonitorSummaryCards
        monitors={data?.monitors ?? []}
        totalItems={totalItems}
        isLoading={isLoading}
      />

      <div className="bg-background/95 sticky top-0 z-20 border-b border-zinc-800/50 py-3">
        <div className="px-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="w-full flex-1">
              <InputGroup className="border-zinc-800 bg-zinc-900/50 focus-within:border-zinc-700">
                <InputGroupAddon>
                  <SearchIcon className="size-4 text-zinc-400" />
                </InputGroupAddon>
                <InputGroupInput
                  type="text"
                  className="text-zinc-200 placeholder:text-zinc-500"
                  placeholder="Search monitor by name or URL..."
                  defaultValue={filters.search ?? ""}
                  onChange={(e) => updateFilters({ search: e.target.value })}
                />
              </InputGroup>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <div className="flex items-center gap-2">
                <Select
                  value={filters.status ?? "all"}
                  onValueChange={(val) =>
                    updateFilters({
                      status:
                        val === "all"
                          ? undefined
                          : (val as FilterValues["status"]),
                    })
                  }
                >
                  <SelectTrigger className="h-10! w-40 border-zinc-800 bg-zinc-900/60 text-xs">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-800 bg-zinc-950">
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="up">Operational</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>

                {(filters.search || filters.status) && (
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() =>
                      updateFilters({ search: undefined, status: undefined })
                    }
                    className="border-zinc-800 bg-zinc-900/60 text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    <RotateCcwIcon className="size-3.5" />
                    Reset
                  </Button>
                )}
              </div>

              <div className="hidden h-5 w-px bg-zinc-800 sm:block" />

              <div className="flex items-center space-x-2">
                <span className="hidden text-xs text-zinc-400 md:inline">
                  {filters.page} / {Math.max(1, totalPages)}
                </span>

                <Button
                  variant="outline"
                  size="icon-lg"
                  className="size-9 border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  onClick={() => updateFilters({ page: filters.page - 1 })}
                  disabled={filters.page <= 1}
                >
                  <ChevronLeftIcon className="size-4" />
                </Button>

                <Button
                  variant="outline"
                  size="icon-lg"
                  className="size-9 border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  onClick={() => updateFilters({ page: filters.page + 1 })}
                  disabled={filters.page >= totalPages}
                >
                  <ChevronRightIcon className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4">
        <MonitorTable
          data={data?.monitors ?? []}
          isLoading={isLoading}
          isError={isError}
          page={filters.page}
          totalPages={Math.max(1, totalPages)}
          onPageChange={(page) => updateFilters({ page })}
        />
      </div>
    </div>
  );
};

export default MonitorsDashboard;
