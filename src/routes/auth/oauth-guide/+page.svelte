<script lang="ts">
	import { page } from '$app/stores';

	const currentUrl = $derived($page.url.origin + $page.url.pathname);
	const authServiceUrl = $derived($page.url.origin);
</script>

<div class="min-h-screen bg-gray-50 p-8">
	<div class="mx-auto max-w-4xl">
		<header class="mb-12">
			<h1 class="text-4xl font-bold text-gray-900">OAuth Flow Implementation Guide</h1>
			<p class="mt-4 text-lg text-gray-600">
				How to integrate your services with the central Auth Service
			</p>
		</header>

		<div class="space-y-12">
			<!-- Overview Section -->
			<section class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">Overview</h2>
				<div class="space-y-4 text-gray-700">
					<p>
						The Auth Service provides centralized authentication for all services in your cluster.
						This guide explains how to implement the OAuth flow in your services.
					</p>
					<div class="rounded-md bg-blue-50 p-4">
						<p class="text-sm font-medium text-blue-800">Key Concepts:</p>
						<ul class="mt-2 list-inside list-disc text-sm text-blue-700">
							<li>Each service registers with the Auth Service</li>
							<li>Users authenticate once with the Auth Service</li>
							<li>Tokens are issued for specific applications</li>
							<li>Services validate tokens locally or via API</li>
						</ul>
					</div>
				</div>
			</section>

			<!-- Flow Diagram -->
			<section class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">Authentication Flow</h2>
				<div class="space-y-6">
					<div class="rounded-lg border border-gray-200 bg-gray-50 p-6">
						<ol class="list-inside list-decimal space-y-4">
							<li class="pb-2">
								<strong>Service Registration</strong>
								<p class="mt-1 text-sm text-gray-600">
									Your service registers with the Auth Service on startup
								</p>
							</li>
							<li class="pb-2">
								<strong>User Access</strong>
								<p class="mt-1 text-sm text-gray-600">
									User tries to access a protected resource in your service
								</p>
							</li>
							<li class="pb-2">
								<strong>Redirect to Auth</strong>
								<p class="mt-1 text-sm text-gray-600">
									Service redirects user to Auth Service with app_id and redirect_uri
								</p>
							</li>
							<li class="pb-2">
								<strong>Authentication</strong>
								<p class="mt-1 text-sm text-gray-600">
									User logs in on Auth Service (if not already authenticated)
								</p>
							</li>
							<li class="pb-2">
								<strong>Token Issuance</strong>
								<p class="mt-1 text-sm text-gray-600">
									Auth Service generates tokens and redirects back to your service
								</p>
							</li>
							<li class="pb-2">
								<strong>Token Storage</strong>
								<p class="mt-1 text-sm text-gray-600">
									Your service receives tokens and stores them securely
								</p>
							</li>
							<li class="pb-2">
								<strong>Resource Access</strong>
								<p class="mt-1 text-sm text-gray-600">
									User accesses the original protected resource with valid tokens
								</p>
							</li>
						</ol>
					</div>
				</div>
			</section>

			<!-- Implementation Steps -->
			<section class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">Implementation Steps</h2>

				<div class="space-y-8">
					<!-- Step 1 -->
					<div class="border-l-4 border-blue-500 pl-6">
						<h3 class="text-xl font-semibold text-gray-900">1. Register Your Service</h3>
						<p class="mt-2 text-gray-600">
							On startup, your service must register with the Auth Service:
						</p>
						<div class="mt-4 rounded-md bg-gray-900 p-4">
							<pre class="overflow-x-auto text-sm text-gray-100"><code
									>POST {'{authServiceUrl}'}/auth/register
&#123;
  "app_id": "your-service-name",
  "callback_url": "https://your-service.com/auth/callback",
  "cluster_key": "your-shared-cluster-key"
&#125;</code
								></pre>
						</div>
						<p class="mt-4 text-sm text-gray-500">
							Store the returned access_key and refresh_key for service-to-service authentication.
						</p>
					</div>

					<!-- Step 2 -->
					<div class="border-l-4 border-blue-500 pl-6">
						<h3 class="text-xl font-semibold text-gray-900">2. Create Auth Middleware</h3>
						<p class="mt-2 text-gray-600">
							Create middleware to check authentication in your service:
						</p>
						<div class="mt-4 rounded-md bg-gray-900 p-4">
							<pre class="overflow-x-auto text-sm text-gray-100"><code
									>// Example middleware for Express/Node.js
async function authMiddleware(req, res, next) &#123;
  const token = req.cookies.access_token ||
                req.headers.authorization?.replace('Bearer ', '');

  if (!token) &#123;
    // Redirect to Auth Service
    const redirectUri = encodeURIComponent(req.originalUrl);
    return res.redirect(
      `{authServiceUrl}/auth/authorize?app_id=your-service-name&redirect_uri=$&#123;redirectUri&#125;`
    );
  &#125;

  // Verify token with Auth Service
  const response = await fetch('{authServiceUrl}/auth/verify', &#123;
    method: 'POST',
    headers: &#123; 'Content-Type': 'application/json' &#125;,
    body: JSON.stringify(&#123; access_key: token &#125;)
  &#125;);

  if (!response.ok) &#123;
    // Token invalid, redirect to login
    const redirectUri = encodeURIComponent(req.originalUrl);
    return res.redirect(
      `{authServiceUrl}/auth/authorize?app_id=your-service-name&redirect_uri=$&#123;redirectUri&#125;`
    );
  &#125;

  const result = await response.json();
  req.user = result.data;
  next();
&#125;
							</code></pre>
						</div>
					</div>

					<!-- Step 3 -->
					<div class="border-l-4 border-blue-500 pl-6">
						<h3 class="text-xl font-semibold text-gray-900">3. Create Callback Endpoint</h3>
						<p class="mt-2 text-gray-600">
							Create an endpoint to receive tokens from Auth Service:
						</p>
						<div class="mt-4 rounded-md bg-gray-900 p-4">
							<pre class="overflow-x-auto text-sm text-gray-100"><code
									>// GET /auth/callback
app.get('/auth/callback', (req, res) => &#123;
  const &#123; access_token, refresh_token, expires_in, user_id, username &#125; = req.query;

  // Store tokens in cookies
  res.cookie('access_token', access_token, &#123;
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: expires_in * 1000,
    sameSite: 'lax'
  &#125;);

  res.cookie('refresh_token', refresh_token, &#123;
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    sameSite: 'lax'
  &#125;);

  // Redirect to original URL or home
  const returnUrl = req.cookies.return_url || '/';
  res.clearCookie('return_url');
  res.redirect(returnUrl);
&#125;);</code
								></pre>
						</div>
					</div>

					<!-- Step 4 -->
					<div class="border-l-4 border-blue-500 pl-6">
						<h3 class="text-xl font-semibold text-gray-900">4. Client-Side Integration</h3>
						<p class="mt-2 text-gray-600">
							For SPA applications, use the provided AuthClient library:
						</p>
						<div class="mt-4 rounded-md bg-gray-900 p-4">
							<pre class="overflow-x-auto text-sm text-gray-100"><code
									>import &#123; createAuthClient &#125; from '@kadmium/auth-client';

const authClient = createAuthClient(&#123;
  authServiceUrl: '{authServiceUrl}',
  appId: 'your-service-name',
  callbackUrl: 'https://your-service.com/auth/callback'
&#125;);

// Check authentication on app start
if (!authClient.isAuthenticated()) &#123;
  authClient.startLogin();
&#125;

// Use in API calls
async function fetchProtectedData() &#123;
  const response = await fetch('/api/protected-data');
  // AuthClient automatically adds Authorization header
  return response.json();
&#125;</code
								></pre>
						</div>
					</div>
				</div>
			</section>

			<!-- API Reference -->
			<section class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">API Reference</h2>
				<div class="space-y-6">
					<div class="rounded-lg border border-gray-200 p-6">
						<h3 class="mb-4 text-lg font-semibold text-gray-900">Auth Service Endpoints</h3>
						<div class="space-y-4">
							<div>
								<code class="rounded bg-gray-100 px-2 py-1 font-mono text-sm"
									>POST /auth/register</code
								>
								<p class="mt-1 text-sm text-gray-600">Register a new service</p>
							</div>
							<div>
								<code class="rounded bg-gray-100 px-2 py-1 font-mono text-sm"
									>GET /auth/authorize</code
								>
								<p class="mt-1 text-sm text-gray-600">Initiate OAuth flow</p>
							</div>
							<div>
								<code class="rounded bg-gray-100 px-2 py-1 font-mono text-sm">POST /auth/login</code
								>
								<p class="mt-1 text-sm text-gray-600">User authentication</p>
							</div>
							<div>
								<code class="rounded bg-gray-100 px-2 py-1 font-mono text-sm"
									>POST /auth/verify</code
								>
								<p class="mt-1 text-sm text-gray-600">Verify access token</p>
							</div>
							<div>
								<code class="rounded bg-gray-100 px-2 py-1 font-mono text-sm"
									>POST /auth/refresh</code
								>
								<p class="mt-1 text-sm text-gray-600">Refresh access token</p>
							</div>
						</div>
					</div>
				</div>
			</section>

			<!-- Testing -->
			<section class="rounded-lg border border-gray-200 bg-white p-8 shadow">
				<h2 class="mb-6 text-2xl font-bold text-gray-900">Testing Your Implementation</h2>
				<div class="space-y-6">
					<div class="rounded-lg border border-blue-200 bg-blue-50 p-6">
						<h3 class="mb-4 text-lg font-semibold text-blue-900">Test OAuth Flow</h3>
						<p class="mb-4 text-blue-700">Try the complete OAuth flow with this test button:</p>
						<a
							href="/auth/authorize?app_id=test-service&redirect_uri={currentUrl}&state=test123"
							class="inline-block rounded-md bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
						>
							Test OAuth Flow
						</a>
						<p class="mt-4 text-sm text-blue-600">
							This will simulate a service redirecting to Auth Service for authentication.
						</p>
					</div>

					<div class="rounded-lg border border-gray-200 bg-gray-50 p-6">
						<h3 class="mb-4 text-lg font-semibold text-gray-900">Example Callback</h3>
						<p class="mb-4 text-gray-700">See an example callback implementation:</p>
						<a
							href="/auth/callback-example"
							class="inline-block rounded-md bg-gray-800 px-6 py-3 font-medium text-white hover:bg-gray-900"
						>
							View Callback Example
						</a>
					</div>
				</div>
			</section>

			<!-- Security Notes -->
			<section class="rounded-lg border border-yellow-200 bg-yellow-50 p-8">
				<h2 class="mb-6 text-2xl font-bold text-yellow-900">Security Considerations</h2>
				<ul class="space-y-3">
					<li class="flex items-start">
						<svg class="mt-1 mr-2 h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
								clip-rule="evenodd"
							/>
						</svg>
						<span class="text-yellow-800">Always use HTTPS in production</span>
					</li>
					<li class="flex items-start">
						<svg class="mt-1 mr-2 h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
								clip-rule="evenodd"
							/>
						</svg>
						<span class="text-yellow-800"
							>Validate redirect_uri against registered callback URL</span
						>
					</li>
					<li class="flex items-start">
						<svg class="mt-1 mr-2 h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
								clip-rule="evenodd"
							/>
						</svg>
						<span class="text-yellow-800">Use state parameter for CSRF protection</span>
					</li>
					<li class="flex items-start">
						<svg class="mt-1 mr-2 h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
								clip-rule="evenodd"
							/>
						</svg>
						<span class="text-yellow-800">Store refresh tokens securely (HttpOnly cookies)</span>
					</li>
				</ul>
			</section>
		</div>
	</div>
</div>
