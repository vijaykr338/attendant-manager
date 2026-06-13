import { clearTokens, getTokens, setTokens } from "@/lib/auth"
import type {
  ActiveEntry,
  ApiError,
  AttendantLoginResponse,
  EntryResponse,
  ExitResponse,
  ZoneStatus,
} from "@/lib/types"
import type { ParkingLocation } from "@/lib/types"

const API_BASE =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000").replace(
    /\/+$/,
    ""
  )

async function parseError(res: Response): Promise<ApiError> {
  try {
    return (await res.json()) as ApiError
  } catch {
    return { detail: "Unexpected error" }
  }
}

// Build a full URL for the backend. The attendant‑manager backend does not expose an
// "/api" prefix (its endpoints are at the root, e.g. "/entry/", "/exit/", etc.).
// Therefore we simply concatenate the base URL with the normalized path.
function buildUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${API_BASE}${normalizedPath}`
}

export async function loginAttendant(phone: string, password: string) {
  const res = await fetch(buildUrl("/accounts/attendant/login/"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, password }),
  })

  if (!res.ok) {
    throw await parseError(res)
  }

  const data = (await res.json()) as AttendantLoginResponse
  setTokens({ access: data.access, refresh: data.refresh })
  return data
}

async function refreshAccessToken() {
  const tokens = getTokens()
  if (!tokens?.refresh) {
    clearTokens()
    return null
  }

  const res = await fetch(buildUrl("/accounts/attendant/refresh/"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })

  if (!res.ok) {
    clearTokens()
    return null
  }

  const data = (await res.json()) as { access: string }
  const nextTokens = { ...tokens, access: data.access }
  setTokens(nextTokens)
  return nextTokens.access
}

async function authedFetch(path: string, init?: RequestInit) {
  const token = getTokens()?.access

  if (!token) {
    throw { detail: "Missing authentication token" } as ApiError
  }

  const request: RequestInit = {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
      Authorization: `Bearer ${token}`,
    },
  }

  let res: Response
  try {
    res = await fetch(buildUrl(path), request)
  } catch {
    throw {
      detail: `Cannot reach backend at ${API_BASE}. Check server and NEXT_PUBLIC_API_BASE_URL.`,
    } as ApiError
  }

  if (res.status === 401) {
    const nextAccess = await refreshAccessToken()
    if (!nextAccess) {
      throw { detail: "Session expired. Please login again." } as ApiError
    }

    try {
      res = await fetch(buildUrl(path), {
        ...request,
        headers: {
          ...(request.headers ?? {}),
          Authorization: `Bearer ${nextAccess}`,
        },
      })
    } catch {
      throw {
        detail: `Cannot reach backend at ${API_BASE}. Check server and NEXT_PUBLIC_API_BASE_URL.`,
      } as ApiError
    }
  }

  if (!res.ok) {
    throw await parseError(res)
  }

  return res
}

const BOOKING_API_PREFIX = "/booking"

export async function createEntry(car_number: string) {
  const res = await authedFetch(`${BOOKING_API_PREFIX}/entry/`, {
    method: "POST",
    body: JSON.stringify({ car_number }),
  })
  return (await res.json()) as EntryResponse
}

export async function createExit(car_number: string, ticket_id?: number) {
  const body: { car_number?: string; ticket_id?: number } = {}
  if (car_number) {
    body.car_number = car_number
  }
  if (ticket_id) {
    body.ticket_id = ticket_id
  }

  const res = await authedFetch(`${BOOKING_API_PREFIX}/exit/`, {
    method: "POST",
    body: JSON.stringify(body),
  })
  return (await res.json()) as ExitResponse
}

// Zones endpoint has been removed from the backend. To keep the frontend
// functional we return an empty array and log a warning for developers.
export async function getZones(): Promise<ZoneStatus[]> {
  console.warn('getZones called but the endpoint no longer exists – returning empty list')
  return []
}

export async function getActiveEntries(carNumber?: string, signal?: AbortSignal) {
  const search = carNumber?.trim()
    ? `?car_number=${encodeURIComponent(carNumber.trim())}`
    : ""
  const res = await authedFetch(`${BOOKING_API_PREFIX}/active/${search}`, { signal })
  return (await res.json()) as ActiveEntry[]
}

// Existing imports …
export async function getLocationSummary(locationId: number): Promise<ParkingLocation> {
  // Calls the existing ParkingLocationDetailAPIView:
  // GET /parking/<id>/
  const res = await authedFetch(`/parking/${locationId}/`);
  return (await res.json()) as ParkingLocation;
}

export async function getLocationOccupancySummary(locationId: number): Promise<{ occupied: number; available: number }> {
  const location = await getLocationSummary(locationId);
  return {
    occupied: location.occupied_slots ?? 0,
    available: location.slots ?? 0,
  };
}