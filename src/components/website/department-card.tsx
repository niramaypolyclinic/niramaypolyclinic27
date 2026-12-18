import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  Ear,
  HeartPulse,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PublicDepartment } from "@/types/public";

const ICON_MAP = {
  Stethoscope,
  HeartPulse,
  Bone,
  Sparkles,
  Baby,
  Activity,
  Ear,
};

export function DepartmentCard({
  department,
}: {
  department: PublicDepartment & { doctorCount?: number };
}) {
  const Icon = ICON_MAP[department.iconName] ?? Stethoscope;

  return (
    <Card className="group flex h-full flex-col justify-between border-border/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-white">
              <Icon className="h-6 w-6" />
            </span>
            {typeof department.doctorCount === "number" && (
              <Badge variant="secondary" className="text-xs font-medium text-clinic-navy">
                {department.doctorCount}{" "}
                {department.doctorCount === 1 ? "Doctor" : "Doctors"}
              </Badge>
            )}
          </div>
          <CardTitle className="mt-4 text-lg font-semibold text-clinic-navy">
            {department.name}
          </CardTitle>
        </CardHeader>
        <CardContent className="pb-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {department.shortDescription}
          </p>
        </CardContent>
      </div>

      <CardFooter className="pt-0">
        <Link
          href={`/departments/${department.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          View Department
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}
