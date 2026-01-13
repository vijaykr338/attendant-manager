// features/parking/components/BookingCard.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Car, Clock, MapPin, User } from "lucide-react";
import { formatDuration } from "../utils/filters";
import type { Booking, ParkingSlot } from "../types/parking";

interface BookingCardProps {
  booking: Booking;
  slot: ParkingSlot;
  actionButton?: React.ReactNode;
  showDuration?: boolean;
  showFare?: boolean;
}

export function BookingCard({ 
  booking, 
  slot, 
  actionButton,
  showDuration = true,
  showFare = false
}: BookingCardProps) {
  const startDate = new Date(booking.start_time);
  const formattedDate = startDate.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const duration = showDuration && !booking.exit_time
    ? formatDuration(booking.start_time)
    : null;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-blue-100 p-2">
              <Car className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold">{booking.vehicle_plate}</h3>
              <p className="text-sm text-muted-foreground">Vehicle Plate</p>
            </div>
          </div>
          <Badge variant="outline" className="text-base font-semibold">
            P{slot.number}
          </Badge>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Start:</span>
            <span className="font-medium">{formattedDate}</span>
          </div>

          {showFare && booking.fare && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Fare:</span>
              <span className="font-medium text-green-600">₹{booking.fare}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Location:</span>
            <span className="font-medium">{booking.location_name}</span>
          </div>
        </div>

        {actionButton && (
          <div className="pt-4 border-t">{actionButton}</div>
        )}
      </CardContent>
    </Card>
  );
}
