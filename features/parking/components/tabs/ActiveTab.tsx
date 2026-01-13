// features/parking/components/tabs/ActiveTab.tsx
"use client";

import { Button } from "@/components/ui/button";
import { LogOut, Loader2 } from "lucide-react";
import { useAttendantParkingData } from "../../api/queries";
import { useCheckoutBooking } from "../../api/mutations";
import { getActiveBookings } from "../../utils/filters";
import { BookingCard } from "../BookingCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import { EmptyState } from "@/components/shared/EmptyState";

interface ActiveTabProps {
  locationId: number;
  zoneId?: number | null;
}

export function ActiveTab({ locationId, zoneId }: ActiveTabProps) {
  const { slots, bookings, isLoading, isError, error, refetch } = useAttendantParkingData(locationId, zoneId ?? null);
  const checkout = useCheckoutBooking(locationId);

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading active bookings..." />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        title="Failed to Load Bookings"
        message={error?.message || "Could not fetch active bookings"}
        onRetry={() => refetch()}
      />
    );
  }

  const activeBookings = getActiveBookings(bookings, slots);
  console.log("hey", activeBookings);

  if (activeBookings.length === 0) {
    return (
      <EmptyState
        icon={LogOut}
        title="No Active Vehicles"
        description="No vehicles are currently parked. Active bookings will appear here."
      />
    );
  }

  const handleCheckout = async (bookingId: number) => {
    const confirmed = window.confirm(
      'Process checkout for this vehicle? This will calculate the parking fare.'
    );
    
    if (!confirmed) return;

    try {
      await checkout.mutateAsync({ bookingId });
    } catch (error) {
      // Error handled by mutation
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          Active Vehicles ({activeBookings.length})
        </h2>
      </div>

      <div className="grid gap-4">
        {activeBookings.map((booking) => {
          const slot = slots.find((s) => s.id === booking.slot_id) ??
            slots.find((s) => s.number === booking.slot_number);
          
          if (!slot) {
            console.error('No slot found for booking:', booking);
            return null;
          }

          return (
            <BookingCard
              key={booking.id}
              booking={booking}
              slot={slot}
              showDuration={true}
              actionButton={
                <Button
                  className="w-full"
                  variant="destructive"
                  onClick={() => handleCheckout(booking.id)}
                  disabled={checkout.isPending}
                >
                  {checkout.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <LogOut className="mr-2 h-4 w-4" />
                      Checkout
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
