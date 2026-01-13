// features/parking/components/slot-grid/SlotGrid.tsx
"use client";

import { useState } from "react";
import { useParkingSlots, useZoneSlots } from "../../api/queries";
import { SlotCard } from "./SlotCard";
import { SlotLegend } from "./SlotLegend";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import { Button } from "@/components/ui/button";
import type { ParkingSlot, SlotStatus } from "../../types/parking";

interface SlotGridProps {
  locationId: number;
  zoneId: number; // Now required
  onSlotClick?: (slot: { id: number; number: number; status: SlotStatus }) => void;
}

export function SlotGrid({ locationId, zoneId, onSlotClick }: SlotGridProps) {
  const zoneQuery = useZoneSlots(zoneId, { enabled: Boolean(zoneId) });

  const isPending = zoneQuery.isPending;
  const isError = zoneQuery.isError;
  const error = zoneQuery.error;
  const refetch = zoneQuery.refetch;

  // Show initial loading state
  if (isPending && !zoneQuery.data) {
    return (
      <div className="h-96 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading parking slots..." />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        title="Failed to Load Slots"
        message={error?.message || "Could not fetch parking slots"}
        onRetry={() => refetch()}
      />
    );
  }

  const slots: ParkingSlot[] = zoneQuery.data?.slots ?? [];

  return (
    <div>
      <SlotLegend />
      
      {/* Loading Overlay During Pagination */}
      {isPending && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50 rounded-lg">
          <LoadingSpinner size="lg" text="Loading page..." />
        </div>
      )}
      
      <div className="relative">
        <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
          {slots.map((slot) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              onClick={() => onSlotClick?.({ id: slot.id, number: slot.number, status: slot.status })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
