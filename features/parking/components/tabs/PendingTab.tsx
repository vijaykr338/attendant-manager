// features/parking/components/tabs/PendingTab.tsx
"use client";

import { Button } from "@/components/ui/button";
import { ClipboardCheck, Loader2 } from "lucide-react";
import { useAttendantParkingData } from "../../api/queries";
import { useCheckInBooking } from "../../api/mutations";
import { getPendingBookings } from "../../utils/filters";
import { BookingCard } from "../BookingCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import { EmptyState } from "@/components/shared/EmptyState";

interface PendingTabProps {
  locationId: number;
  zoneId?: number | null;
}

export function PendingTab({ locationId, zoneId }: PendingTabProps) {
  const { slots, bookings, isLoading, isError, error, refetch } = useAttendantParkingData(locationId, zoneId ?? null);
  const checkIn = useCheckInBooking(locationId);

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading pending bookings..." />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        title="Failed to Load Bookings"
        message={error?.message || "Could not fetch pending bookings"}
        onRetry={() => refetch()}
      />
    );
  }

  const pendingBookings = getPendingBookings(bookings, slots);

  if (pendingBookings.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="No Pending Check-ins"
        description="All reservations have been processed. New bookings will appear here."
      />
    );
  }

  const handleCheckIn = async (vehiclePlate: string) => {
    try {
      await checkIn.mutateAsync({ vehicle_plate: vehiclePlate });
    } catch (error) {
      // Error handled by mutation
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          Pending Check-ins ({pendingBookings.length})
        </h2>
      </div>

      <div className="grid gap-4">
        {pendingBookings.map((booking) => {
          const slot = slots.find((s) => s.id === booking.slot_id) ??
            slots.find((s) => s.number === booking.slot_number);
          
          if (!slot) {
            console.error('No slot found for pending booking:', booking);
            return null;
          }

          return (
            <BookingCard
              key={booking.id}
              booking={booking}
              slot={slot}
              showDuration={false}
              actionButton={
                <Button
                  className="w-full"
                  onClick={() => handleCheckIn(booking.vehicle_plate)}
                  disabled={checkIn.isPending}
                >
                  {checkIn.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Checking in...
                    </>
                  ) : (
                    <>
                      <ClipboardCheck className="mr-2 h-4 w-4" />
                      Check In
                    </>
                  )}
                </Button>
              }
            />
          );
        })}
      </div>
    </div>
  );
}
