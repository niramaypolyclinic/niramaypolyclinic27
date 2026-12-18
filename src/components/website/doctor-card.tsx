import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock, Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { formatINR } from "@/lib/format";
import type { PublicDoctor } from "@/types/public";

export function DoctorCard({ doctor }: { doctor: PublicDoctor }) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden border-border/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="relative flex items-center justify-center bg-secondary/45 px-6 pt-6 pb-4">
        <div className="relative h-36 w-36 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-sm">
          <Image
            src={doctor.imageUrl}
            alt={doctor.fullName}
            fill
            sizes="144px"
            className="object-cover"
          />
        </div>
        <Badge className="absolute right-4 top-4 bg-white/95 text-clinic-navy hover:bg-white shadow-xs">
          {doctor.departmentName}
        </Badge>
      </div>

      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-lg font-bold text-clinic-navy">{doctor.fullName}</h3>
          <p className="text-sm font-medium text-primary">{doctor.specialization}</p>
          <p className="mt-1 text-xs text-muted-foreground">{doctor.qualification}</p>
        </div>

        <div className="mt-auto space-y-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5 text-primary" />
              Experience
            </span>
            <span className="font-semibold text-clinic-navy">
              {doctor.experienceYears} Years
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Timings
            </span>
            <span className="font-medium text-clinic-navy text-right">
              {doctor.workingHoursLabel}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Consultation Fee
            </span>
            <span className="text-sm font-bold text-clinic-navy">
              {formatINR(doctor.consultationFee)}
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="grid grid-cols-2 gap-2.5 border-t border-border/60 bg-clinic-bg/60 p-4">
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href={`/doctors/${doctor.slug}`}>View Profile</Link>
        </Button>
        <Button asChild size="sm" className="w-full">
          <Link href={`/book-appointment?doctor=${doctor.slug}`}>Book Now</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
