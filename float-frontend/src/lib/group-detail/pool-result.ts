const KEY = 'float:poolResult';

export type DepositResult = {
	kind: 'deposit';
	groupPubkey: string;
	amountMinor: number;
	depositTo: number;
	shareTo: number;
	poolTotal: number;
	tx?: string;
};

export type DeployResult = {
	kind: 'deploy';
	groupPubkey: string;
	amountMinor: number;
	tx?: string;
};

export type RecallResult = {
	kind: 'recall';
	groupPubkey: string;
	amountMinor: number;
	yieldMinor: number;
	tx?: string;
};

export type PoolResult = DepositResult | DeployResult | RecallResult;

export function savePoolResult(result: PoolResult) {
	try {
		sessionStorage.setItem(KEY, JSON.stringify(result));
	} catch {
		/* ignore */
	}
}

export function takePoolResult<T extends PoolResult['kind']>(
	kind: T,
	groupPubkey: string
): Extract<PoolResult, { kind: T }> | null {
	try {
		const raw = sessionStorage.getItem(KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as PoolResult;
		if (parsed.kind !== kind || parsed.groupPubkey !== groupPubkey) return null;
		sessionStorage.removeItem(KEY);
		return parsed as Extract<PoolResult, { kind: T }>;
	} catch {
		return null;
	}
}