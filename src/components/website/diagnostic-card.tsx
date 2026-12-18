import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { formatINR } from "@/lib/format";
import type { PublicDiagnosticService } from "@/types/public";

function getModalityLabel(service: PublicDiagnosticService): string {
  const lower = service.name.toLowerCase();
  if (lower.includes("usg") || lower.includes("doppler") || lower.includes("sonography") || lower.includes("follicular") || lower.includes("pregnancy")) {
    return "USG & Doppler";
  }
  if (lower.includes("ecg")) {
    return "ECG Facility";
  }
  if (service.category === "X_RAY") {
    return "Digital X-Ray";
  }
  return "Blood & Pathology";
}

export function DiagnosticCard({
  service,
}: {
  service: PublicDiagnosticService;
}) {
  const effectivePrice = service.discountedPrice ?? service.price;
  const hasDiscount =
    typeof service.discountedPrice === "number" &&
    service.discountedPrice < service.price;
  const modalityLabel = getModalityLabel(service);

  return (
    <Card className="flex h-full flex-col overflow-hidden border-border/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="relative h-40 w-full bg-clinic-bg">
        <Image
          src={service.imageUrl}
          alt={service.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        <Badge
          className={
            service.category === "X_RAY"
              ? "absolute left-3 top-3 bg-clinic-navy text-white"
              : "absolute left-3 top-3 bg-primary text-white"
          }
        >
          {modalityLabel}
        </Badge>
      </div>

      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-base font-bold text-clinic-navy">{service.name}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {service.shortDescription}
          </p>
        </div>

        <div className="mt-auto space-y-1.5 rounded-xl bg-clinic-bg p-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>{service.reportTurnaround}</span>
          </div>
          <div className="flex items-start gap-1.5">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="line-clamp-2">{service.preparationInstructions}</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t border-border/60 px-5 py-3.5">
        <div>
          <span className="text-lg font-bold text-clinic-navy">
            {formatINR(effectivePrice)}
          </span>
          {hasDiscount && (
            <span className="ml-2 text-xs text-muted-foreground line-through">
              {formatINR(service.price)}
            </span>
          )}
        </div>
        <Button asChild size="sm">
          <Link
            href={`/diagnostics/book?category=${service.category}&service=${service.slug}`}
          >
            Book Test
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
