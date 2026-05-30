"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/session-context";
import { signOut } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";

export function Header() {
	const router = useRouter();
	const { data: session, isPending, refetch } = useSession();

	return (
		<header className="border-b">
			<div className="container mx-auto flex h-16 items-center justify-between px-4">
				<Link href="/" className="text-xl font-bold">
					yntskit-web
				</Link>
				<div className="flex items-center gap-4">
					{isPending ? (
						<div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
					) : session?.user ? (
						<div className="flex items-center gap-3">
							<span className="text-sm font-medium">
								{session.user.email}
							</span>
							<Button
								variant="outline"
								size="sm"
								onClick={async () => {
								await signOut();
								await refetch();
								router.push("/login");
							}}
							>
								ログアウト
							</Button>
						</div>
					) : (
						<Button asChild variant="default" size="sm">
							<Link href="/login">ログイン</Link>
						</Button>
					)}
				</div>
			</div>
		</header>
	);
}

