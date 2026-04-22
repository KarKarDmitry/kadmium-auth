<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { createAuthClient } from '$lib/client/auth';

	// Configuration for test service
	const authServiceUrl = browser ? window.location.origin : '';
	const appId = 'test-service';
	const callbackUrl = browser ? `${window.location.origin}/auth/callback-example` : '';

	// Create single auth client instance
	let authClient = $state<any>(null);
	let isAuthenticated = $state(false);
	let user = $state<any>(null);
	let tokens = $state<any>(null);
	let loading = $state(true);
	let error = $state('');

	onMount(() => {
		if (browser) {
			// Initialize auth client
			authClient = createAuthClient({
				authServiceUrl,
				appId,
				callbackUrl
			});
			checkAuth();
		} else {
			loading = false;
		}
	});

	async function checkAuth() {
		if (!browser || !authClient) {
			loading = false;
			return;
		}

		try {
			console.log('🔍 Checking authentication...');
			isAuthenticated = authClient.isAuthenticated();
			console.log('🔍 isAuthenticated:', isAuthenticated);

			if (isAuthenticated) {
				console.log('✅ User is authenticated');
				user = authClient.getUser();
				tokens = {
					accessToken: authClient.getAccessToken(),
					refreshToken: authClient.getRefreshToken()
				};
				console.log('🔍 Tokens retrieved');

				// Verify token with auth service
				try {
					const verifiedUser = await authClient.verifyToken(tokens.accessToken!);
					user = verifiedUser;
					console.log('✅ Token verified');
				} catch (verifyError) {
					console.warn('⚠️ Token verification failed:', verifyError);
					// Token might be expired, try to refresh
					await handleRefresh();
				}
			} else {
				console.log('❌ User not authenticated, showing login button');
				console.log(
					'🔍 Would redirect to:',
					`${authServiceUrl}/auth/authorize?app_id=${appId}&redirect_uri=${encodeURIComponent(window.location.href)}`
				);
				// Not authenticated - show login button (no auto-redirect)
			}
		} catch (err) {
			console.error('💥 Error in checkAuth:', err);
			error = err instanceof Error ? err.message : 'Authentication check failed';
		} finally {
			loading = false;
		}
	}

	async function handleLogin() {
		if (!browser || !authClient) return;

		try {
			console.log('🔍 Manual login triggered');
			console.log('🔍 Current URL:', window.location.href);
			console.log('🔍 Auth client config:', {
				authServiceUrl,
				appId,
				callbackUrl
			});
			authClient.startLogin(window.location.href, 'test-state-' + Date.now());
		} catch (err) {
			console.error('💥 Error in handleLogin:', err);
			error = err instanceof Error ? err.message : 'Login failed';
		}
	}

	async function handleRefresh() {
		if (!browser || !authClient) return;

		try {
			const refreshed = await authClient.refreshToken();
			if (refreshed) {
				await checkAuth();
			} else {
				// Refresh failed, need to login again
				isAuthenticated = false;
				user = null;
				tokens = null;
			}
		} catch (err) {
			error = err instanceof Error ? err.message : 'Token refresh failed';
		}
	}

	async function handleLogout() {
		if (!browser || !authClient) return;

		try {
			authClient.logout();
			isAuthenticated = false;
			user = null;
			tokens = null;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Logout failed';
		}
	}

	async function testProtectedApi() {
		if (!browser || !authClient || !tokens?.accessToken) return;

		try {
			const response = await fetch('/auth/verify', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${tokens.accessToken}`
				},
				body: JSON.stringify({ access_key: tokens.accessToken })
			});

			if (response.ok) {
				const result = await response.json();
				alert(
					`API call successful!\nUser: ${result.data.username}\nRoles: ${result.data.roles.join(', ')}`
				);
			} else {
				alert('API call failed. Token might be invalid.');
			}
		} catch (err) {
			alert('API call error: ' + (err instanceof Error ? err.message : 'Unknown error'));
		}
	}

	function decodeToken(token: string) {
		if (!browser) return null;

		try {
			const base64Url = token.split('.')[1];
			const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
			const jsonPayload = decodeURIComponent(
				atob(base64)
					.split('')
					.map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
					.join('')
			);
			return JSON.parse(jsonPayload);
		} catch {
			return null;
		}
	}
</script>

<div class="min-h-screen bg-gray-50 p-8">
	<div class="mx-auto max-w-4xl">
		<header class="mb-12">
			<h1 class="text-4xl font-bold text-gray-900">Test Service - OAuth Integration</h1>
			<p class="mt-4 text-lg text-gray-600">
				This page demonstrates how to integrate a service with the central Auth Service
			</p>
		</header>

		{#if loading}
			<div class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<div class="text-center">
					<div
						class="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"
					></div>
					<p class="mt-4 text-gray-700">Checking authentication status...</p>
				</div>
			</div>
		{:else}
			<!-- Authentication Status -->
			<div class="mb-8 rounded-lg border border-gray-200 bg-white p-8 shadow">
				<div class="mb-6 flex items-center justify-between">
					<h2 class="text-2xl font-bold text-gray-900">Authentication Status</h2>
					<div class="flex items-center space-x-4">
						{#if isAuthenticated}
							<span
								class="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800"
							>
								<svg class="mr-1.5 h-2 w-2 fill-green-500" viewBox="0 0 6 6">
									<circle cx="3" cy="3" r="3" />
								</svg>
								Authenticated
							</span>
						{:else}
							<span
								class="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-800"
							>
								<svg class="mr-1.5 h-2 w-2 fill-red-500" viewBox="0 0 6 6">
									<circle cx="3" cy="3" r="3" />
								</svg>
								Not Authenticated
							</span>
						{/if}
					</div>
				</div>

				{#if error}
					<div class="mb-6 rounded-md border border-red-200 bg-red-50 p-4">
						<p class="text-sm font-medium text-red-800">Error</p>
						<p class="mt-1 text-sm text-red-600">{error}</p>
					</div>
				{/if}

				{#if isAuthenticated}
					<div class="space-y-6">
						<!-- User Info -->
						<div class="rounded-lg border border-gray-200 p-6">
							<h3 class="mb-4 text-lg font-semibold text-gray-900">User Information</h3>
							<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
								<div>
									<p class="text-sm font-medium text-gray-500">User ID</p>
									<p class="mt-1 font-mono text-sm text-gray-900">{user?.id}</p>
								</div>
								<div>
									<p class="text-sm font-medium text-gray-500">Username</p>
									<p class="mt-1 text-gray-900">{user?.username}</p>
								</div>
								<div>
									<p class="text-sm font-medium text-gray-500">Roles</p>
									<p class="mt-1 text-gray-900">{user?.roles?.join(', ') || 'None'}</p>
								</div>
								<div>
									<p class="text-sm font-medium text-gray-500">Groups</p>
									<p class="mt-1 text-gray-900">{user?.groups?.join(', ') || 'None'}</p>
								</div>
								<div>
									<p class="text-sm font-medium text-gray-500">Application ID</p>
									<p class="mt-1 text-gray-900">{user?.app_id || 'Not specified'}</p>
								</div>
							</div>
						</div>

						<!-- Token Info -->
						<div class="rounded-lg border border-gray-200 p-6">
							<h3 class="mb-4 text-lg font-semibold text-gray-900">Token Information</h3>
							<div class="space-y-4">
								<div>
									<p class="text-sm font-medium text-gray-500">Access Token</p>
									<div class="mt-1">
										<code
											class="block max-w-full overflow-x-auto rounded bg-gray-100 p-2 text-xs text-gray-900"
										>
											{tokens?.accessToken
												? tokens.accessToken.substring(0, 50) + '...'
												: 'No token'}
										</code>
									</div>
									{#if tokens?.accessToken}
										<div class="mt-2">
											<details class="text-sm">
												<summary class="cursor-pointer text-blue-600 hover:text-blue-800">
													View Token Payload
												</summary>
												<pre
													class="mt-2 overflow-x-auto rounded bg-gray-900 p-4 text-xs text-gray-100">
{JSON.stringify(decodeToken(tokens.accessToken), null, 2)}</pre>
											</details>
										</div>
									{/if}
								</div>
								<div>
									<p class="text-sm font-medium text-gray-500">Refresh Token</p>
									<code
										class="mt-1 block max-w-full overflow-x-auto rounded bg-gray-100 p-2 text-xs text-gray-900"
									>
										{tokens?.refreshToken
											? tokens.refreshToken.substring(0, 50) + '...'
											: 'No token'}
									</code>
								</div>
							</div>
						</div>

						<!-- Actions -->
						<div class="flex flex-wrap gap-4">
							<button
								on:click={testProtectedApi}
								class="rounded-md bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
							>
								Test Protected API
							</button>
							<button
								on:click={handleRefresh}
								class="rounded-md bg-yellow-600 px-6 py-3 font-medium text-white hover:bg-yellow-700"
							>
								Refresh Token
							</button>
							<button
								on:click={handleLogout}
								class="rounded-md bg-red-600 px-6 py-3 font-medium text-white hover:bg-red-700"
							>
								Logout
							</button>
						</div>
					</div>
				{:else}
					<div class="text-center">
						<div class="mx-auto max-w-md">
							<svg
								class="mx-auto h-16 w-16 text-gray-400"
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
							<h3 class="mt-6 text-xl font-semibold text-gray-900">Not Authenticated</h3>
							<p class="mt-2 text-gray-600">
								You need to authenticate with the Auth Service to access this service.
							</p>
							<div class="mt-8">
								<button
									on:click={handleLogin}
									class="rounded-md bg-blue-600 px-8 py-3 text-lg font-medium text-white hover:bg-blue-700"
								>
									Login with Auth Service
								</button>
							</div>
							<p class="mt-4 text-sm text-gray-500">
								This will redirect you to the central Auth Service for authentication.
							</p>
						</div>
					</div>
				{/if}
			</div>

			<!-- Flow Explanation -->
			<div class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">How This Works</h2>
				<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
					<div class="rounded-lg border border-blue-200 bg-blue-50 p-6">
						<div class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
							<svg
								class="h-6 w-6 text-blue-600"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									stroke-width="2"
									d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
								/>
							</svg>
						</div>
						<h3 class="mb-2 text-lg font-semibold text-blue-900">1. Service Registration</h3>
						<p class="text-blue-700">
							The service registers with the Auth Service using its app_id and callback URL.
						</p>
					</div>
					<div class="rounded-lg border border-blue-200 bg-blue-50 p-6">
						<div class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
							<svg
								class="h-6 w-6 text-blue-600"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									stroke-width="2"
									d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
								/>
							</svg>
						</div>
						<h3 class="mb-2 text-lg font-semibold text-blue-900">2. OAuth Redirect</h3>
						<p class="text-blue-700">
							When authentication is needed, the service redirects to Auth Service with app_id.
						</p>
					</div>
					<div class="rounded-lg border border-blue-200 bg-blue-50 p-6">
						<div class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
							<svg
								class="h-6 w-6 text-blue-600"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									stroke-width="2"
									d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
								/>
							</svg>
						</div>
						<h3 class="mb-2 text-lg font-semibold text-blue-900">3. Token Exchange</h3>
						<p class="text-blue-700">
							After login, Auth Service redirects back with tokens that the service stores.
						</p>
					</div>
				</div>
			</div>

			<!-- Configuration -->
			<div class="mt-8 rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">Service Configuration</h2>
				<div class="rounded-lg border border-gray-200 bg-gray-50 p-6">
					<pre class="overflow-x-auto text-sm text-gray-900"><code
							>// Service configuration
const config = &#123;
  authServiceUrl: {authServiceUrl},
  appId: {appId},
  callbackUrl: {callbackUrl}
&#125;;

// Initialize auth client
const authClient = createAuthClient(config);

// Check authentication on app start
if (!authClient.isAuthenticated()) &#123;
  // Redirect to Auth Service
  authClient.startLogin(window.location.href);
&#125;

// Use in API calls - automatically adds Authorization header
const response = await fetch('/api/protected-data');</code
						></pre>
				</div>
			</div>
		{/if}
	</div>
</div>
