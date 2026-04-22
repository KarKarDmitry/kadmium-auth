let originalFetch: typeof globalThis.fetch;
let initialized = false;

export function initAuthClient(): void {
	if (typeof window === 'undefined' || initialized) return;
	initialized = true;

	const access = localStorage.getItem('access_key');
	const refresh = localStorage.getItem('refresh_key');
	const user = localStorage.getItem('user');

	(window as any)._authTokens = {
		accessToken: access,
		refreshToken: refresh,
		user: user ? JSON.parse(user) : null
	};

	originalFetch = window.fetch;

	(window as any)._authRefresh = async (): Promise<boolean> => {
		const { refreshToken } = (window as any)._authTokens ?? {};
		if (!refreshToken) return false;

		try {
			const res = await fetch('/auth/refresh', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ refresh_key: refreshToken })
			});

			if (!res.ok) return false;

			const result = await res.json();
			if (!result.success) return false;

			const newAccess = result.data.access_key;
			localStorage.setItem('access_key', newAccess);
			(window as any)._authTokens = {
				...((window as any)._authTokens ?? {}),
				accessToken: newAccess
			};

			document.cookie = `auth_access_token=${newAccess}; path=/; max-age=900; SameSite=Lax`;

			return true;
		} catch {
			return false;
		}
	};

	window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;

		const isApiCall = url.startsWith('/api') || url.startsWith('/admin') || url.startsWith('/auth');
		if (!isApiCall || !access) {
			return originalFetch(input, init);
		}

		const headers = new Headers(init?.headers);
		headers.set('Authorization', `Bearer ${access}`);
		if (!headers.has('Content-Type')) {
			headers.set('Content-Type', 'application/json');
		}

		const res = await originalFetch(input, { ...init, headers });

		if (res.status === 401) {
			const refreshed = await (window as any)._authRefresh?.();
			if (refreshed) {
				const newAccess = localStorage.getItem('access_key');
				headers.set('Authorization', `Bearer ${newAccess}`);

				const retryRes = await originalFetch(input, { ...init, headers });
				return retryRes;
			}
			localStorage.clear();
			window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
		}

		return res;
	};
}