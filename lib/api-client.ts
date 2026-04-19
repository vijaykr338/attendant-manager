import { clearTokens, getTokens, setTokens } from "@/lib/auth"
import type {
  ActiveEntry,
  ApiError,
  AttendantLoginResponse,
  EntryResponse,
  ExitResponse,
  ZoneStatus,
} from "@/lib/types"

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

function buildUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  const baseEndsWithApi = /\/api$/i.test(API_BASE)
  const joinedPath =
    baseEndsWithApi && normalizedPath.startsWith("/api/")
      ? normalizedPath.slice(4)
      : normalizedPath

  return `${API_BASE}${joinedPath}`
}

export async function loginAttendant(phone: string, password: string) {
  const res = await fetch(buildUrl("/api/accounts/attendant/login/"), {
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

  const res = await fetch(buildUrl("/api/accounts/attendant/refresh/"), {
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

export async function createEntry(car_number: string) {
  const res = await authedFetch("/api/entry/", {
    method: "POST",
    body: JSON.stringify({ car_number }),
  })
  return (await res.json()) as EntryResponse
}

export async function createExit(car_number: string) {
  const res = await authedFetch("/api/exit/", {
    method: "POST",
    body: JSON.stringify({ car_number }),
  })
  return (await res.json()) as ExitResponse
}

export async function getZones() {
  const res = await authedFetch("/api/zones/")
  return (await res.json()) as ZoneStatus[]
}

export async function getActiveEntries(carNumber?: string, signal?: AbortSignal) {
  const search = carNumber?.trim()
    ? `?car_number=${encodeURIComponent(carNumber.trim())}`
    : ""
  const res = await authedFetch(`/api/active/${search}`, { signal })
  return (await res.json()) as ActiveEntry[]
}
