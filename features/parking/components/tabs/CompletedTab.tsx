// features/parking/components/tabs/CompletedTab.tsx
"use client";

import { Archive } from "lucide-react";
import { useAttendantParkingData } from "../../api/queries";
import { getCompletedBookings } from "../../utils/filters";
import { BookingCard } from "../BookingCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import { EmptyState } from "@/components/shared/EmptyState";

interface CompletedTabProps {
  locationId: number;
  zoneId?: number | null;
}

export function CompletedTab({ locationId, zoneId }: CompletedTabProps) {
  const { slots, bookings, isLoading, isError, error, refetch } = useAttendantParkingData(locationId, zoneId ?? null);

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading completed bookings..." />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        title="Failed to Load History"
        message={error?.message || "Could not fetch completed bookings"}
        onRetry={() => refetch()}
      />
    );
  }

  const completedBookings = getCompletedBookings(bookings);

  if (completedBookings.length === 0) {
    return (
      <EmptyState
        icon={Archive}
        title="No Completed Bookings"
        description="Checked out vehicles will appear in this history."
      />
    );
  }

  // Sort by exit time (most recent first)
  const sortedBookings = [...completedBookings].sort((a, b) => {
    if (!a.exit_time || !b.exit_time) return 0;
    return new Date(b.exit_time).getTime() - new Date(a.exit_time).getTime();
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          Completed ({completedBookings.length})
        </h2>
      </div>

      <div className="grid gap-4">
        {sortedBookings.map((booking) => {
          const slot = slots.find((s) => s.id === booking.slot_id) ??
            slots.find((s) => s.number === booking.slot_number);
          
          if (!slot) {
            console.error('No slot found for completed booking:', booking);
            return null;
          }

          return (
            <BookingCard
              key={booking.id}
              booking={booking}
              slot={slot}
              showDuration={false}
              showFare={true}
            />
          );
        })}
      </div>
    </div>
  );
}
