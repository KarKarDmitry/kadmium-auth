/**
 * Client-side authentication library for services using the Auth Service
 * This library provides utilities for handling OAuth flow with the central Auth Service
 */

export interface AuthConfig {
	/** URL of the Auth Service */
	authServiceUrl: string;
	/** Application ID registered with the Auth Service */
	appId: string;
	/** Callback URL for receiving tokens */
	callbackUrl: string;
	/** Optional: Custom storage for tokens (defaults to localStorage) */
	storage?: TokenStorage;
}

export interface TokenStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

export interface TokenResponse {
	access_token: string;
	refresh_token: string;
	expires_in: number;
	token_type: string;
	user_id: string;
	username: string;
	app_id?: string;
	state?: string;
}

export interface UserInfo {
	id: string;
	username: string;
	email?: string;
	roles: string[];
	groups: string[];
	app_id?: string;
}

export class AuthClient {
	private config: AuthConfig;
	private storage: TokenStorage;
	private refreshInProgress: boolean = false;
	private refreshPromise: Promise<boolean> | null = null;

	constructor(config: AuthConfig) {
		this.config = config;
		this.storage = config.storage || {
			getItem: (key) => localStorage.getItem(key),
			setItem: (key, value) => localStorage.setItem(key, value),
			removeItem: (key) => localStorage.removeItem(key)
		};
	}

	/**
	 * Initialize the auth client
	 * Should be called when the application starts
	 */
	public init(): void {
		this.setupFetchInterceptor();
		this.setupTokenRefresh();
	}

	/**
	 * Check if user is authenticated
	 */
	public isAuthenticated(): boolean {
		return !!this.getAccessToken();
	}

	/**
	 * Get current access token
	 */
	public getAccessToken(): string | null {
		return this.storage.getItem(`${this.config.appId}_access_token`);
	}

	/**
	 * Get current refresh token
	 */
	public getRefreshToken(): string | null {
		return this.storage.getItem(`${this.config.appId}_refresh_token`);
	}

	/**
	 * Get user info from storage
	 */
	public getUser(): UserInfo | null {
		const userJson = this.storage.getItem(`${this.config.appId}_user`);
		return userJson ? JSON.parse(userJson) : null;
	}

	/**
	 * Get return URL from storage
	 */
	public getReturnUrl(): string | null {
		return this.storage.getItem(`${this.config.appId}_return_url`);
	}

	/**
	 * Start OAuth flow by redirecting to Auth Service
	 * @param redirectUri The URI to return to after authentication
	 * @param state Optional state parameter for CSRF protection
	 */
	public startLogin(redirectUri?: string, state?: string): void {
		console.log('🚀 AuthClient.startLogin called');
		console.log('🔧 Config:', this.config);

		const currentUrl = window.location.href;
		const targetRedirectUri = redirectUri || currentUrl;

		console.log('🔗 Current URL:', currentUrl);
		console.log('🔗 Target redirect URI:', targetRedirectUri);

		const authUrl = new URL(`${this.config.authServiceUrl}/auth/authorize`);
		authUrl.searchParams.set('app_id', this.config.appId);
		authUrl.searchParams.set('redirect_uri', targetRedirectUri);

		if (state) {
			authUrl.searchParams.set('state', state);
		}

		console.log('🎯 Generated auth URL:', authUrl.toString());
		console.log('🎯 Full URL breakdown:', {
			href: authUrl.href,
			origin: authUrl.origin,
			pathname: authUrl.pathname,
			search: authUrl.search,
			searchParams: Object.fromEntries(authUrl.searchParams.entries())
		});

		// Store the current URL for returning after auth
		this.storage.setItem(`${this.config.appId}_return_url`, currentUrl);
		console.log('💾 Stored return URL:', currentUrl);

		console.log('🔄 Redirecting to:', authUrl.toString());
		window.location.href = authUrl.toString();
	}

	/**
	 * Handle OAuth callback with tokens
	 * Should be called on the callback page
	 */
	public async handleCallback(): Promise<TokenResponse> {
		const url = new URL(window.location.href);
		const accessToken = url.searchParams.get('access_token');
		const refreshToken = url.searchParams.get('refresh_token');
		const expiresIn = url.searchParams.get('expires_in');
		const tokenType = url.searchParams.get('token_type');
		const userId = url.searchParams.get('user_id');
		const username = url.searchParams.get('username');
		const state = url.searchParams.get('state');
		const appId = url.searchParams.get('app_id');

		if (!accessToken || !refreshToken) {
			throw new Error('Missing tokens in callback');
		}

		const tokenResponse: TokenResponse = {
			access_token: accessToken,
			refresh_token: refreshToken,
			expires_in: expiresIn ? parseInt(expiresIn) : 900,
			token_type: tokenType || 'Bearer',
			user_id: userId || '',
			username: username || '',
			app_id: appId || undefined,
			state: state || undefined
		};

		// Store tokens
		this.saveTokens(tokenResponse);

		// Fetch user info
		await this.fetchUserInfo(accessToken);

		return tokenResponse;
	}

	/**
	 * Logout user
	 * @param redirectTo Optional URL to redirect after logout
	 */
	public logout(redirectTo?: string): void {
		// Clear local tokens
		this.clearTokens();

		// Redirect to auth service logout or specified URL
		if (redirectTo) {
			window.location.href = redirectTo;
		}
	}

	/**
	 * Refresh access token using refresh token
	 */
	public async refreshToken(): Promise<boolean> {
		// Prevent multiple simultaneous refresh attempts
		if (this.refreshInProgress && this.refreshPromise) {
			return this.refreshPromise;
		}

		this.refreshInProgress = true;
		this.refreshPromise = this.performRefresh();

		try {
			const result = await this.refreshPromise;
			return result;
		} finally {
			this.refreshInProgress = false;
			this.refreshPromise = null;
		}
	}

	/**
	 * Verify token with Auth Service
	 */
	public async verifyToken(token: string): Promise<UserInfo> {
		const response = await fetch(`${this.config.authServiceUrl}/auth/verify`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ access_key: token })
		});

		if (!response.ok) {
			throw new Error('Token verification failed');
		}

		const result = await response.json();
		return result.data;
	}

	/**
	 * Setup automatic token refresh
	 */
	private setupTokenRefresh(): void {
		// Check token expiration periodically
		setInterval(() => {
			const token = this.getAccessToken();
			if (token) {
				this.checkTokenExpiration(token);
			}
		}, 60000); // Check every minute
	}

	/**
	 * Setup fetch interceptor to add Authorization header
	 */
	private setupFetchInterceptor(): void {
		const originalFetch = window.fetch;

		window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
			const request = new Request(input, init);
			const url = request.url;

			// Only intercept calls to our own API
			const isApiCall = url.startsWith('/api') || url.includes(window.location.origin);

			if (isApiCall) {
				const token = this.getAccessToken();
				if (token) {
					const headers = new Headers(init?.headers);
					headers.set('Authorization', `Bearer ${token}`);

					const response = await originalFetch(input, { ...init, headers });

					// Handle 401 Unauthorized
					if (response.status === 401) {
						const refreshed = await this.refreshToken();
						if (refreshed) {
							const newToken = this.getAccessToken();
							if (newToken) {
								headers.set('Authorization', `Bearer ${newToken}`);
								return originalFetch(input, { ...init, headers });
							}
						}

						// Refresh failed, start login flow
						this.startLogin(window.location.href);
						throw new Error('Authentication required');
					}

					return response;
				}
			}

			return originalFetch(input, init);
		};
	}

	/**
	 * Save tokens to storage
	 */
	private saveTokens(tokens: TokenResponse): void {
		this.storage.setItem(`${this.config.appId}_access_token`, tokens.access_token);
		this.storage.setItem(`${this.config.appId}_refresh_token`, tokens.refresh_token);
		this.storage.setItem(
			`${this.config.appId}_token_expiry`,
			(Date.now() + tokens.expires_in * 1000).toString()
		);
	}

	/**
	 * Clear all tokens from storage
	 */
	private clearTokens(): void {
		this.storage.removeItem(`${this.config.appId}_access_token`);
		this.storage.removeItem(`${this.config.appId}_refresh_token`);
		this.storage.removeItem(`${this.config.appId}_token_expiry`);
		this.storage.removeItem(`${this.config.appId}_user`);
		this.storage.removeItem(`${this.config.appId}_return_url`);
	}

	/**
	 * Fetch user info from Auth Service
	 */
	private async fetchUserInfo(accessToken: string): Promise<void> {
		try {
			const userInfo = await this.verifyToken(accessToken);
			this.storage.setItem(`${this.config.appId}_user`, JSON.stringify(userInfo));
		} catch (error) {
			console.warn('Failed to fetch user info:', error);
		}
	}

	/**
	 * Check if token is expired or about to expire
	 */
	private checkTokenExpiration(token: string): void {
		try {
			// Simple check - we could decode JWT to get exact expiry
			const expiryStr = this.storage.getItem(`${this.config.appId}_token_expiry`);
			if (expiryStr) {
				const expiry = parseInt(expiryStr);
				const now = Date.now();
				const buffer = 5 * 60 * 1000; // 5 minutes buffer

				if (expiry - now < buffer) {
					// Token will expire soon, refresh it
					this.refreshToken().catch((error) => {
						console.warn('Failed to refresh token:', error);
					});
				}
			}
		} catch (error) {
			console.warn('Error checking token expiration:', error);
		}
	}

	/**
	 * Perform the actual token refresh
	 */
	private async performRefresh(): Promise<boolean> {
		const refreshToken = this.getRefreshToken();
		if (!refreshToken) {
			return false;
		}

		try {
			const response = await fetch(`${this.config.authServiceUrl}/auth/refresh`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ refresh_key: refreshToken })
			});

			if (!response.ok) {
				return false;
			}

			const result = await response.json();
			if (!result.success) {
				return false;
			}

			// Update access token
			this.storage.setItem(`${this.config.appId}_access_token`, result.data.access_key);
			this.storage.setItem(
				`${this.config.appId}_token_expiry`,
				(Date.now() + result.data.expires_in * 1000).toString()
			);

			return true;
		} catch (error) {
			console.error('Token refresh failed:', error);
			return false;
		}
	}
}

/**
 * Create and initialize an AuthClient instance
 */
export function createAuthClient(config: AuthConfig): AuthClient {
	const client = new AuthClient(config);
	client.init();
	return client;
}

/**
 * Utility function to handle callback page
 */
export async function handleAuthCallback(config: AuthConfig): Promise<void> {
	const client = new AuthClient(config);

	try {
		const tokens = await client.handleCallback();

		// Redirect to return URL or home
		const returnUrl = client.getReturnUrl() || '/';
		window.location.href = returnUrl;
	} catch (error) {
		console.error('Auth callback failed:', error);
		// Redirect to login on error
		window.location.href = '/login';
	}
}
