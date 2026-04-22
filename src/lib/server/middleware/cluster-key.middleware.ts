import type { RequestEvent } from '@sveltejs/kit';
import { CLUSTER_KEY } from '../utils/constants';
import { UnauthorizedError } from '../utils/errors';

export function getClusterKeyFromRequest(event: RequestEvent): string | null {
	const header = event.request.headers.get('X-Cluster-Key');
	if (header) return header;

	const url = new URL(event.request.url);
	return url.searchParams.get('cluster_key');
}

export function getClusterKeyFromBody(event: RequestEvent): Promise<string | null> {
	return event.request.json().then((body: any) => body?.cluster_key);
}

export async function requireClusterKey(event: RequestEvent): Promise<string> {
	const key = getClusterKeyFromRequest(event) ?? (await getClusterKeyFromBody(event));

	if (!key || key !== CLUSTER_KEY) {
		throw new UnauthorizedError('Invalid cluster key');
	}

	return key;
}

export function isValidClusterKey(key: string): boolean {
	return key === CLUSTER_KEY;
}
