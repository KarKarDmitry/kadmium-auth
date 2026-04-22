<script lang="ts">
	import { page } from '$app/stores';
	import { browser } from '$app/environment';
	import Input from '$lib/ui/components/Input.svelte';
	import Button from '$lib/ui/components/Button.svelte';
	import FormField from '$lib/ui/elements/FormField.svelte';

	let username = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');

	// Get redirect parameter from URL or use default
	const redirect = $derived($page.url.searchParams.get('redirect') || '/admin');
	const state = $derived($page.url.searchParams.get('state') || '');

	// Check if this is an OAuth flow (only on client side)
	const isOAuthFlow = $derived(browser && getCookie('oauth_app_id'));

	async function handleSubmit(e: Event) {
		e.preventDefault();
		loading = true;
		error = '';

		try {
			const res = await fetch('/auth/login', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json'
				},
				body: JSON.stringify({ username, password })
			});

			const result = await res.json();
			console.log('Login response:', result);

			if (!res.ok) {
				throw new Error(result.message || 'Login failed');
			}

			// Check if this is an OAuth flow (has app_id in cookies)
			const appId = getCookie('oauth_app_id');
			const redirectUri = getCookie('oauth_redirect_uri');
			const oauthState = getCookie('oauth_state');

			console.log('🔍 OAuth Debug - Cookies:', { appId, redirectUri, oauthState });
			console.log('🔍 OAuth Debug - appId truthy:', !!appId);
			console.log('🔍 OAuth Debug - redirectUri truthy:', !!redirectUri);
			console.log('🔍 OAuth Debug - Both truthy:', !!(appId && redirectUri));

			if (appId && redirectUri) {
				console.log('✅ Entering OAuth flow block');
				// This is an OAuth flow - redirect back to application
				console.log('🔍 Creating callback URL from:', redirectUri);
				try {
					const callbackUrl = new URL(redirectUri);
					console.log('✅ Callback URL created:', callbackUrl.toString());

					// Add tokens to callback URL
					callbackUrl.searchParams.set('access_token', result.data.access_key);
					// refresh_key is an object with token and tokenId properties
					const refreshToken =
						typeof result.data.refresh_key === 'object'
							? result.data.refresh_key.token
							: result.data.refresh_key;
					callbackUrl.searchParams.set('refresh_token', refreshToken);
					callbackUrl.searchParams.set('expires_in', result.data.expires_in.toString());
					callbackUrl.searchParams.set('token_type', 'Bearer');

					// Add user info
					callbackUrl.searchParams.set('user_id', result.data.user_id);
					callbackUrl.searchParams.set('username', result.data.user.username);

					// Add state for CSRF protection if present
					if (oauthState) {
						callbackUrl.searchParams.set('state', oauthState);
					}
					if (state) {
						callbackUrl.searchParams.set('state', state);
					}

					console.log('🔍 Final callback URL:', callbackUrl.toString());
					console.log('🔍 Redirecting to callback URL...');

					// Clear OAuth cookies
					clearOAuthCookies();

					// Redirect to application callback URL
					window.location.href = callbackUrl.toString();
					return;
				} catch (error) {
					console.error('❌ Error creating callback URL:', error);
					console.error('❌ redirectUri value:', redirectUri);
					throw error;
				}
			}

			// Regular login flow (no OAuth)
			console.log('⚠️ Entering regular login flow (not OAuth)');
			console.log('⚠️ Redirecting to:', redirect);

			// Save to localStorage for API calls
			localStorage.setItem('access_key', result.data.access_key);
			// refresh_key is an object with token and tokenId properties
			const refreshToken =
				typeof result.data.refresh_key === 'object'
					? result.data.refresh_key.token
					: result.data.refresh_key;
			localStorage.setItem('refresh_key', refreshToken);
			localStorage.setItem('user', JSON.stringify(result.data.user));

			// Also save as cookie for server-side auth
			document.cookie = `auth_access_token=${result.data.access_key}; path=/; max-age=900; SameSite=Lax`;
			document.cookie = `auth_refresh_token=${refreshToken}; path=/; max-age=604800; SameSite=Lax`;

			window.location.href = redirect;
		} catch (err) {
			console.error('Login error:', err);
			const errorMessage = err instanceof Error ? err.message : 'Login failed';
			error = errorMessage;
			loading = false;
		}
	}

	// Helper function to get cookie value (client-side only)
	function getCookie(name: string): string | null {
		if (!browser) return null;

		// Debug: log all cookies
		console.log('🍪 All cookies:', document.cookie);

		const cookies = document.cookie.split('; ');
		console.log('🍪 Split cookies:', cookies);

		for (const cookie of cookies) {
			const [cookieName, ...cookieValueParts] = cookie.split('=');
			const cookieValue = cookieValueParts.join('='); // In case value contains '='

			console.log(`🍪 Checking cookie: "${cookieName}" = "${cookieValue}"`);

			if (cookieName === name) {
				console.log(`✅ Found cookie "${name}":`, cookieValue);
				// Decode URI component for encoded values like redirect_uri
				const decodedValue = decodeURIComponent(cookieValue);
				console.log(`✅ Decoded value:`, decodedValue);
				return decodedValue;
			}
		}

		console.log(`❌ Cookie "${name}" not found`);
		return null;
	}

	// Helper function to clear OAuth cookies (client-side only)
	function clearOAuthCookies(): void {
		if (!browser) return;

		document.cookie = 'oauth_app_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
		document.cookie = 'oauth_redirect_uri=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
		document.cookie = 'oauth_state=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
	}
</script>

<div class="flex min-h-screen items-center justify-center bg-gray-50">
	<div class="w-full max-w-md p-8">
		<div class="mb-8 text-center">
			<svg
				class="mx-auto h-12 w-12 text-blue-600"
				fill="none"
				stroke="currentColor"
				viewBox="0 0 24 24"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
				/>
			</svg>
			<h1 class="mt-4 text-2xl font-bold text-gray-900">Sign In</h1>
			<p class="mt-2 text-sm text-gray-500">Auth Service</p>

			{#if isOAuthFlow}
				<div class="mt-4 rounded-md border border-blue-200 bg-blue-50 p-3">
					<p class="text-sm text-blue-700">Sign in to access the application</p>
				</div>
			{/if}
		</div>

		<form
			onsubmit={handleSubmit}
			class="space-y-6 rounded-lg border border-gray-200 bg-white p-8 shadow"
		>
			{#if error}
				<div class="rounded-md border border-red-200 bg-red-50 p-4">
					<p class="text-sm text-red-600">{error}</p>
				</div>
			{/if}

			<FormField label="Username" required>
				<Input type="text" bind:value={username} placeholder="Enter username" required />
			</FormField>

			<FormField label="Password" required>
				<Input type="password" bind:value={password} placeholder="Enter password" required />
			</FormField>

			<Button type="submit" variant="primary" size="lg" {loading}>Sign In</Button>
		</form>
	</div>
</div>
