// app/attendant/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogOut, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

// Feature components
import { SlotGrid } from "@/features/parking/components/slot-grid/SlotGrid";
import { DashboardStats } from "@/features/parking/components/DashboardStats";
import { PendingTab } from "@/features/parking/components/tabs/PendingTab";
import { ActiveTab } from "@/features/parking/components/tabs/ActiveTab";
import { CompletedTab } from "@/features/parking/components/tabs/CompletedTab";
import { OfflineAssignDialog } from "@/features/parking/components/dialogs/OfflineAssignDialog";

// Hooks
import { useAttendantParkingData, useZonesByLocation, useParkingLocations } from "@/features/parking/api/queries";
import { getPendingBookings, getActiveBookings, getCompletedBookings } from "@/features/parking/utils/filters";

// Store
import { useAuthStore } from "@/store/authStore";

export default function AttendantDashboard() {
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);
  
  const locationsQuery = useParkingLocations();
  const [locationId, setLocationId] = useState<number | null>(null);

  // Initialize location to first available once fetched
  useEffect(() => {
    if (locationId === null && locationsQuery.data?.length) {
      setLocationId(locationsQuery.data[0].id);
    }
  }, [locationId, locationsQuery.data]);

  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(null);
  const zonesQuery = useZonesByLocation(locationId ?? -1, { enabled: locationId !== null });

  // Initialize zone to first available when location changes
  useEffect(() => {
    if (locationId !== null && zonesQuery.data?.zones?.length) {
      // Reset to first zone when location changes or zones load
      if (selectedZoneId === null || !zonesQuery.data.zones.some(z => z.id === selectedZoneId)) {
        setSelectedZoneId(zonesQuery.data.zones[0].id);
      }
    }
  }, [locationId, zonesQuery.data, selectedZoneId]);

  const { slots, bookings, isLoading, refetch } = useAttendantParkingData(locationId ?? -1, selectedZoneId);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ id: number; number: number } | null>(null);

  // Calculate tab counts
  const pendingCount = getPendingBookings(bookings, slots).length;
  const activeCount = getActiveBookings(bookings, slots).length;
  const completedCount = getCompletedBookings(bookings).length;

  const handleSlotClick = (slot: { id: number; number: number; status: string }) => {
    if (slot.status === "free") {
      setSelectedSlot({ id: slot.id, number: slot.number });
      setDialogOpen(true);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/attendant/login");
  };

  if (locationId === null || selectedZoneId === null) {
    if (locationsQuery.isPending) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading locations...
        </div>
      );
    }
    if (zonesQuery.isPending && locationId !== null) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading zones...
        </div>
      );
    }
    if (!locationsQuery.data || locationsQuery.data.length === 0) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-sm text-gray-500 gap-4">
          <p>No parking locations found.</p>
          <Button variant="outline" onClick={handleLogout}>Logout</Button>
        </div>
      );
    }
    if (locationId !== null && zonesQuery.data?.zones && zonesQuery.data.zones.length === 0) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-sm text-gray-500 gap-4">
          <p>No zones found for this location.</p>
          <Button variant="outline" onClick={handleLogout}>Logout</Button>
        </div>
      );
    }
    // Waiting for zone to be auto-selected
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Attendant Dashboard
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage parking slots and bookings
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Location</span>
                <select
                  value={locationId ?? ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    const nextId = value ? Number(value) : null;
                    setLocationId(nextId);
                    // Zone will be auto-selected by useEffect
                    setSelectedZoneId(null);
                  }}
                  className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                  disabled={locationsQuery.isPending || locationsQuery.isError}
                >
                  {(locationsQuery.data ?? []).map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Zone</span>
                <select
                  value={selectedZoneId ?? ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedZoneId(value ? Number(value) : null);
                  }}
                  className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                  disabled={zonesQuery.isPending || zonesQuery.isError || !zonesQuery.data?.zones?.length}
                >
                  {(zonesQuery.data?.zones ?? []).map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <DashboardStats slots={slots} />

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left Column: Slot Grid */}
          <Card>
            <CardHeader>
              <CardTitle>Parking Slots</CardTitle>
              <p className="text-sm text-muted-foreground">
                Click on a free slot to assign it to a walk-in customer
              </p>
            </CardHeader>
            <CardContent>
              <SlotGrid
                locationId={locationId}
                zoneId={selectedZoneId}
                onSlotClick={handleSlotClick}
              />
            </CardContent>
          </Card>

          {/* Right Column: Bookings Tabs */}
          <Card>
            <CardHeader>
              <CardTitle>Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="pending" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="pending" className="relative">
                    Pending
                    {pendingCount > 0 && (
                      <Badge
                        variant="secondary"
                        className="ml-2 px-2 py-0 text-xs"
                      >
                        {pendingCount}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="active" className="relative">
                    Active
                    {activeCount > 0 && (
                      <Badge
                        variant="secondary"
                        className="ml-2 px-2 py-0 text-xs"
                      >
                        {activeCount}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="completed" className="relative">
                    Completed
                    {completedCount > 0 && (
                      <Badge
                        variant="secondary"
                        className="ml-2 px-2 py-0 text-xs"
                      >
                        {completedCount}
                      </Badge>
                    )}
                  </TabsTrigger>
                </TabsList>

                <div className="mt-6">
                  <TabsContent value="pending" className="mt-0">
                    <PendingTab locationId={locationId} zoneId={selectedZoneId} />
                  </TabsContent>

                  <TabsContent value="active" className="mt-0">
                    <ActiveTab locationId={locationId} zoneId={selectedZoneId} />
                  </TabsContent>

                  <TabsContent value="completed" className="mt-0">
                    <CompletedTab locationId={locationId} zoneId={selectedZoneId} />
                  </TabsContent>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Offline Assignment Dialog */}
      {selectedSlot && (
        <OfflineAssignDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          slotId={selectedSlot.id}
          slotNumber={selectedSlot.number}
          locationId={locationId}
        />
      )}
    </div>
  );
}
