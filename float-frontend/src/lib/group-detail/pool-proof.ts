const KEY = (group: string) => `float:lastDeploy:${group}`;

export function saveLastDeploySig(groupPubkey: string, signature: string) {
	try {
		localStorage.setItem(
			KEY(groupPubkey),
			JSON.stringify({ signature, at: Date.now() })
		);
	} catch {
		/* ignore */
	}
}

export function loadLastDeploySig(
	groupPubkey: string
): { signature: string; at: number } | null {
	try {
		const raw = localStorage.getItem(KEY(groupPubkey));
		if (!raw) return null;
		return JSON.parse(raw) as { signature: string; at: number };
	} catch {
		return null;
	}
}

export function explorerAddress(pubkey: string, cluster: 'devnet' | 'mainnet-beta' = 'devnet') {
	return `https://explorer.solana.com/address/${pubkey}?cluster=${cluster}`;
}

export function explorerTx(signature: string, cluster: 'devnet' | 'mainnet-beta' = 'devnet') {
	return `https://explorer.solana.com/tx/${signature}?cluster=${cluster}`;
}