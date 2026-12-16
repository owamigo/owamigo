#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, Address, BytesN, Env};

#[contracttype]
#[derive(Clone)]
struct Hold {
    merchant: Address,
    limit: i128,
    expires: u64,
    closed: bool,
}

#[contract]
pub struct Escrow;

#[contractimpl]
impl Escrow {
    pub fn __constructor(env: Env, asset: Address) {
        env.storage().instance().set(&0u32, &asset);
    }

    // Payer-scoped IDs prevent a third party from occupying a booking.
    pub fn reserve(env: Env, payer: Address, id: BytesN<32>, merchant: Address, limit: i128) {
        payer.require_auth();
        assert!(limit > 0 && merchant != env.current_contract_address());
        let key = (payer.clone(), id);
        let store = env.storage().persistent();
        assert!(!store.has(&key), "duplicate");
        let hold = Hold {
            merchant,
            limit,
            expires: env.ledger().timestamp() + 86400,
            closed: false,
        };
        store.set(&key, &hold);
        let asset: Address = env.storage().instance().get(&0u32).unwrap();
        token::Client::new(&env, &asset).transfer(&payer, &env.current_contract_address(), &limit);
    }

    // Zero returns the full deposit. Expired holds can only be refunded.
    pub fn close(env: Env, payer: Address, id: BytesN<32>, charge: i128) {
        let key = (payer.clone(), id);
        let store = env.storage().persistent();
        let mut hold: Hold = store.get(&key).unwrap();
        assert!(!hold.closed && charge >= 0 && charge <= hold.limit);
        if env.ledger().timestamp() >= hold.expires {
            assert!(charge == 0);
        } else {
            payer.require_auth();
        }
        hold.closed = true;
        store.set(&key, &hold);
        let asset: Address = env.storage().instance().get(&0u32).unwrap();
        let token = token::Client::new(&env, &asset);
        let here = env.current_contract_address();
        if charge > 0 {
            token.transfer(&here, &hold.merchant, &charge);
        }
        if charge < hold.limit {
            token.transfer(&here, &payer, &(hold.limit - charge));
        }
    }
}
