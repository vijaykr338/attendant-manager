export type AttendantLoginResponse = {
  refresh: string
  access: string
}

export type EntryResponse = {
  car_number: string
  zone: string
  entry_time: string
}

export type ExitResponse = {
  car_number: string
  zone: string
  entry_time: string
  exit_time: string
  duration: string
}

export type ZoneStatus = {
  zone: string
  capacity: number
  occupied: number
  available: number
}

// New type for ParkingLocation, reflecting backend serializer
export type ParkingLocation = {
  id: number
  name: string
  address: string
  location: {
    type: string
    coordinates: [number, number]
  }
  hourly_rate: string
  slots: number // Available slots
  total_slots: number | null // Total capacity
  occupied_slots: number | null // Calculated occupied slots
  images: Array<{ id: number; picture_link: string }>
}

export type ActiveEntry = {
  car_number: string
  zone: string
  entry_time: string
}

export type ApiError = {
  error?: string
  detail?: string
  non_field_errors?: string[]
}

export type Tokens = {
  access: string
  refresh: string
}

export type ExitHistoryItem = {
  car_number: string
  zone: string
  exit_time: string
  duration: string
}
