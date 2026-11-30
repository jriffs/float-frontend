import { PublicKey } from '@solana/web3.js';
import {
	fetchGroup,
	fetchPool,
	fetchMemberBalance,
	fetchGroupMembers,
	connection, poolPda
} from '#lib/program/client.ts';
import { GROUP_STATUS } from '#lib/program/constants.ts';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { getProfiles, shortAddress } from '#lib/supabase/profiles.ts';


export type PoolUiPhase =
	| 'off' // pool_enabled false
	| 'idle' // enabled, not deployed, has or no value
	| 'deployed'
	| 'closed'; // group closed — withdraw path

export interface PoolView {
	groupPubkey: string;
	creator: string;
	groupName: string;
	phase: PoolUiPhase;
	isCreator: boolean;
	poolEnabled: boolean;
	isDeployed: boolean;
	totalValue: number;
	totalShares: number;
	totalPrincipal: number;
	myShares: number;
	myPrincipal: number;
	myValue: number;
	lastHarvestTs: number;
	/** Pool USDC ATA balance (minor units). */
	poolAtaAmount: number;
	/** On-chain kamino_vault, or null. */
	kaminoVault: string | null;
	/** Heuristic consistency after deploy/recall. */
	statusNote: string | null;
	depositors: {
		wallet: string;
		displayName: string;
		principal: number; // depositedPrincipal
		shares: number;
		pct: number; // 0–100
		isYou: boolean;
		isCreator: boolean;
	}[];
}

export type PoolLoadState =
	| { status: 'loading' }
	| { status: 'ready'; view: PoolView }
	| { status: 'error'; message: string };

export async function loadPoolView(
	groupPubkey: string,
	myWallet: string
): Promise<PoolLoadState> {
	try {
		const groupPk = new PublicKey(groupPubkey);
		const group = await fetchGroup(groupPk);
		if (!group) return { status: 'error', message: 'Group not found.' };

		const me = await fetchMemberBalance(groupPk, new PublicKey(myWallet));
		if (!me) return { status: 'error', message: 'You are not a member of this group.' };

		const isCreator = group.creator.toBase58() === myWallet;
		const poolEnabled = group.poolEnabled;
		const closed = group.status === GROUP_STATUS.Closed;

		let totalValue = 0;
		let totalShares = 0;
		let totalPrincipal = 0;
		let isDeployed = false;
		let lastHarvestTs = 0;
		let poolAtaAmount = 0;
		let kaminoVault: string | null = null;
		const poolPk = poolPda(groupPk);

		if (poolEnabled) {
			const pool = await fetchPool(groupPk);
			try {
				const mint = group.settlementMint;
				const ata = getAssociatedTokenAddressSync(mint, poolPk, true);
				const bal = await connection().getTokenAccountBalance(ata);
				poolAtaAmount = Number(bal.value.amount);
			} catch {
				poolAtaAmount = 0;
			}
			if (pool) {
				totalValue = pool.totalValue;
				totalShares = pool.totalShares;
				totalPrincipal = pool.totalPrincipal;
				isDeployed = pool.isDeployed;
				lastHarvestTs = pool.lastHarvestTs;
				kaminoVault = pool.kaminoVault?.toBase58?.()
					? pool.kaminoVault.toBase58()
					: null;
				if (kaminoVault === '11111111111111111111111111111111') {
					kaminoVault = null;
				}
			}
		}

		let statusNote: string | null = null;
		if (poolEnabled && isDeployed && poolAtaAmount > 1000) {
			// > dust
			statusNote =
				'Marked deployed but pool still holds USDC. Status may be stale — tap Verify.';
		} else if (poolEnabled && !isDeployed && poolAtaAmount === 0 && totalValue > 0) {
			statusNote =
				'Pool value is non-zero but the pool wallet is empty. Refresh pool value or check recall.';
		}

		const myShares = me.poolShares;
		const myPrincipal = me.depositedPrincipal;
		const myValue =
			totalShares > 0 ? Math.floor((totalValue * myShares) / totalShares) : 0;

		let phase: PoolUiPhase = 'off';
		if (closed) phase = 'closed';
		else if (!poolEnabled) phase = 'off';
		else if (isDeployed) phase = 'deployed';
		else phase = 'idle';

		const members = await fetchGroupMembers(groupPk);
		const wallets = members.map((m) => m.member.toBase58());
		let profileMap = new Map<string, { display_name: string }>();
		try {
			profileMap = await getProfiles(wallets);
		} catch {
			/* optional */
		}

		const depositors = members
			.filter((m) => m.depositedPrincipal > 0 || m.poolShares > 0)
			.map((m) => {
				const w = m.member.toBase58();
				const pct = totalShares > 0 ? (100 * m.poolShares) / totalShares : 0;
				return {
					wallet: w,
					displayName:
						w === myWallet
							? 'You'
							: (profileMap.get(w)?.display_name ?? shortAddress(w)),
					principal: m.depositedPrincipal,
					shares: m.poolShares,
					pct,
					isYou: w === myWallet,
					isCreator: w === group.creator.toBase58()
				};
			})
			.sort((a, b) => b.principal - a.principal);

		return {
			status: 'ready',
			view: {
				groupPubkey,
				creator: group.creator.toBase58(),
				groupName: group.name,
				phase,
				isCreator,
				poolEnabled,
				isDeployed,
				totalValue,
				totalShares,
				totalPrincipal,
				myShares,
				myPrincipal,
				myValue,
				lastHarvestTs,
				poolAtaAmount,
				kaminoVault,
				statusNote,
				depositors
			}
		};
	} catch (e) {
		return {
			status: 'error',
			message: e instanceof Error ? e.message : 'Could not load pool.'
		};
	}
}