<script lang="ts">
	import { onMount } from 'svelte';
	import { handleAuthCallback } from '$lib/client/auth';

	// Configuration for this example service
	const config = {
		authServiceUrl: 'http://localhost:5173',
		appId: 'example-service',
		callbackUrl: 'http://localhost:5173/auth/callback-example'
	};

	let status = $state('Processing authentication...');
	let error = $state('');

	onMount(async () => {
		try {
			await handleAuthCallback(config);
			status = 'Authentication successful! Redirecting...';
		} catch (err) {
			error = err instanceof Error ? err.message : 'Authentication failed';
			status = 'Authentication failed';
		}
	});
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
					d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
				/>
			</svg>
			<h1 class="mt-4 text-2xl font-bold text-gray-900">Authentication Callback</h1>
			<p class="mt-2 text-sm text-gray-500">Example Service</p>
		</div>

		<div class="space-y-6 rounded-lg border border-gray-200 bg-white p-8 shadow">
			{#if error}
				<div class="rounded-md border border-red-200 bg-red-50 p-4">
					<p class="text-sm font-medium text-red-800">Error</p>
					<p class="mt-1 text-sm text-red-600">{error}</p>
				</div>
			{/if}

			<div class="text-center">
				<div class="mb-4">
					<div
						class="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"
					></div>
				</div>
				<p class="text-gray-700">{status}</p>
			</div>

			{#if error}
				<div class="pt-4">
					<a
						href="/login"
						class="block w-full rounded-md bg-blue-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
					>
						Try Again
					</a>
				</div>
			{/if}
		</div>

		<div class="mt-8 rounded-lg border border-gray-200 bg-gray-50 p-6">
			<h2 class="mb-4 text-lg font-semibold text-gray-900">How this works:</h2>
			<ol class="list-inside list-decimal space-y-2 text-sm text-gray-600">
				<li>User clicks login in your service</li>
				<li>Redirects to Auth Service with app_id and redirect_uri</li>
				<li>User logs in on Auth Service</li>
				<li>Auth Service redirects back to this callback URL with tokens</li>
				<li>This page processes tokens and stores them</li>
				<li>User is redirected back to your application</li>
			</ol>
		</div>
	</div>
</div>
