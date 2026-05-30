"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";
import type { ReactNode } from "react";

const API_BASE_URL =
	process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";
const AUTH_BASE = `${API_BASE_URL}/api/auth`;

interface User {
	id: string;
	email: string;
	name: string;
	emailVerified: boolean;
	image?: string | null;
	createdAt: string;
	updatedAt: string;
}

interface SessionData {
	user: User;
	session: {
		id: string;
		token: string;
		expiresAt: string;
		userId: string;
	};
}

interface SessionContextValue {
	data: SessionData | null;
	isPending: boolean;
	refetch: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
	const [data, setData] = useState<SessionData | null>(null);
	const [isPending, setIsPending] = useState(true);

	const fetchSession = useCallback(async () => {
		try {
			const res = await fetch(`${AUTH_BASE}/get-session`, {
				credentials: "include",
			});
			setData(res.ok ? await res.json() : null);
		} catch {
			setData(null);
		} finally {
			setIsPending(false);
		}
	}, []);

	useEffect(() => {
		fetchSession();
	}, [fetchSession]);

	return (
		<SessionContext.Provider value={{ data, isPending, refetch: fetchSession }}>
			{children}
		</SessionContext.Provider>
	);
}

export function useSession() {
	const ctx = useContext(SessionContext);
	if (!ctx) throw new Error("useSession must be used within SessionProvider");
	return ctx;
}
