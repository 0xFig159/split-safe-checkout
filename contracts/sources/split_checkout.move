/// SplitSafe Checkout - Multi-party split payment coordination on Sui.
///
/// A merchant creates a checkout with N participants, each pays an equal share.
/// When all participants have paid, the merchant claims the total.
/// If the deadline passes before all payments are collected, a timeout refund
/// returns the accumulated balance to the merchant.
#[allow(lint(self_transfer))]
module split_checkout::checkout;

use sui::balance::{Self, Balance};
use sui::clock::{Self, Clock};
use sui::coin::{Self, Coin};
use sui::event;
use sui::object::{Self, ID};
use sui::sui::SUI;
use sui::transfer;
use sui::tx_context::{Self, TxContext};

// === Status constants ===

/// Checkout is open for payments.
const STATUS_OPEN: u8 = 0;
/// All participants paid; merchant claimed.
const STATUS_COMPLETE: u8 = 1;
/// Deadline passed; refund issued.
const STATUS_REFUNDED: u8 = 2;

// === Error codes ===

/// Caller is not the checkout merchant.
const ENotMerchant: u64 = 1;
/// Deadline has already passed.
const EDeadlinePassed: u64 = 2;
/// Deadline has not passed yet.
const EDeadlineNotPassed: u64 = 3;
/// This participant already paid.
const EAlreadyPaid: u64 = 4;
/// Caller is not in the participant list.
const ENotParticipant: u64 = 5;
/// Not all participants have paid.
const ENotFullyPaid: u64 = 6;
/// Checkout is already complete or refunded.
const EAlreadyComplete: u64 = 7;
/// Payment amount does not match the required share.
const EInvalidAmount: u64 = 8;
/// Participant index is out of bounds.
const EInvalidIndex: u64 = 9;
/// Participant list is empty.
const ENoParticipants: u64 = 10;

// === Core object ===

/// A split-payment checkout that coordinates N participants paying equal shares.
public struct Checkout has key {
    id: UID,
    /// Merchant who will receive the total payment.
    merchant: address,
    /// Total SUI amount required (in MIST).
    total_amount: u64,
    /// Accumulated SUI balance from participants.
    paid_balance: Balance<SUI>,
    /// Each participant's share (total_amount / num_participants).
    share_amount: u64,
    /// Number of participants.
    num_participants: u8,
    /// Bitmap: 0 = unpaid, 1 = paid.
    paid_bitmap: vector<u8>,
    /// Participant addresses, indexed 0..num_participants-1.
    participants: vector<address>,
    /// Unix timestamp ms after which timeout_refund can be called.
    deadline: u64,
    /// 0 = Open, 1 = Complete, 2 = Refunded.
    status: u8,
    /// Creation timestamp ms.
    created_at: u64,
}

// === Events ===

public struct CheckoutCreated has copy, drop {
    checkout_id: ID,
    merchant: address,
    total_amount: u64,
    share_amount: u64,
    num_participants: u8,
    deadline: u64,
}

public struct SharePaid has copy, drop {
    checkout_id: ID,
    participant: address,
    index: u8,
    amount: u64,
}

public struct CheckoutComplete has copy, drop {
    checkout_id: ID,
    merchant: address,
    total_amount: u64,
}

public struct CheckoutRefunded has copy, drop {
    checkout_id: ID,
    merchant: address,
    amount: u64,
}

// === Public entry functions ===

/// Create a new split checkout and share it so participants can pay.
///
/// `participants` — list of payer addresses (2–255).
/// `total_amount` — total SUI in MIST; must be evenly divisible by `num_participants`.
/// `deadline` — Unix timestamp ms after which `timeout_refund` unlocks.
public fun create_checkout(
    participants: vector<address>,
    total_amount: u64,
    deadline: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let num = vector::length(&participants);
    assert!(num > 0, ENoParticipants);
    assert!(num <= 255, EInvalidIndex);

    let share_amount = total_amount / (num as u64);
    assert!(share_amount > 0, EInvalidAmount);
    // Ensure evenly divisible
    assert!(share_amount * (num as u64) == total_amount, EInvalidAmount);

    // Build zero-filled paid_bitmap
    let mut paid_bitmap: vector<u8> = vector[];
    let mut i = 0u64;
    while (i < num) {
        vector::push_back(&mut paid_bitmap, 0);
        i = i + 1;
    };

    let checkout = Checkout {
        id: object::new(ctx),
        merchant: tx_context::sender(ctx),
        total_amount,
        paid_balance: balance::zero<SUI>(),
        share_amount,
        num_participants: num as u8,
        paid_bitmap,
        participants,
        deadline,
        status: STATUS_OPEN,
        created_at: clock::timestamp_ms(clock),
    };

    emit_event_created(&checkout);
    transfer::share_object(checkout);
}

/// A participant pays their equal share.
///
/// `participant_index` — index in the checkout's participant list.
/// `payment` — Coin<SUI> whose value must equal the share amount exactly.
public fun pay_share(
    checkout: &mut Checkout,
    participant_index: u8,
    payment: Coin<SUI>,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let now = clock::timestamp_ms(clock);
    assert!(now <= checkout.deadline, EDeadlinePassed);
    assert!(checkout.status == STATUS_OPEN, EAlreadyComplete);

    let idx = participant_index as u64;
    assert!(idx < vector::length(&checkout.participants), EInvalidIndex);

    let participant = vector::borrow(&checkout.participants, idx);
    assert!(tx_context::sender(ctx) == *participant, ENotParticipant);

    let paid = vector::borrow_mut(&mut checkout.paid_bitmap, idx);
    assert!(*paid == 0, EAlreadyPaid);

    assert!(coin::value(&payment) == checkout.share_amount, EInvalidAmount);

    // Accept the coin into the checkout balance
    balance::join(&mut checkout.paid_balance, coin::into_balance(payment));
    *paid = 1;

    emit_event_paid(checkout, *participant, participant_index);
}

/// Merchant claims the total after all participants have paid.
public fun claim(
    checkout: &mut Checkout,
    ctx: &mut TxContext,
) {
    assert!(tx_context::sender(ctx) == checkout.merchant, ENotMerchant);
    assert!(checkout.status == STATUS_OPEN, EAlreadyComplete);

    // Verify all participants paid
    let num = vector::length(&checkout.paid_bitmap);
    let mut i = 0;
    while (i < num) {
        let paid = vector::borrow(&checkout.paid_bitmap, i);
        assert!(*paid == 1, ENotFullyPaid);
        i = i + 1;
    };

    checkout.status = STATUS_COMPLETE;

    let total = balance::value(&checkout.paid_balance);
    transfer::public_transfer(
        coin::from_balance(balance::split(&mut checkout.paid_balance, total), ctx),
        tx_context::sender(ctx),
    );

    emit_event_complete(checkout, total);
}

/// Timeout refund — anyone can call after deadline to release accumulated
/// balance back to the merchant.
public fun timeout_refund(
    checkout: &mut Checkout,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let now = clock::timestamp_ms(clock);
    assert!(now > checkout.deadline, EDeadlineNotPassed);
    assert!(checkout.status == STATUS_OPEN, EAlreadyComplete);

    checkout.status = STATUS_REFUNDED;

    let amount = balance::value(&checkout.paid_balance);

    if (amount > 0) {
        transfer::public_transfer(
            coin::from_balance(balance::split(&mut checkout.paid_balance, amount), ctx),
            checkout.merchant,
        );
    };

    emit_event_refunded(checkout, amount);
}

// === View helpers (callable from scripts) ===

public fun is_paid(checkout: &Checkout, idx: u8): bool {
    let i = idx as u64;
    if (i < vector::length(&checkout.paid_bitmap)) {
        *vector::borrow(&checkout.paid_bitmap, i) == 1
    } else {
        false
    }
}

public fun paid_count(checkout: &Checkout): u8 {
    let num = vector::length(&checkout.paid_bitmap);
    let mut count = 0;
    let mut i = 0;
    while (i < num) {
        if (*vector::borrow(&checkout.paid_bitmap, i) == 1) {
            count = count + 1;
        };
        i = i + 1;
    };
    count
}

public fun share_amount(checkout: &Checkout): u64 { checkout.share_amount }
public fun total_amount(checkout: &Checkout): u64 { checkout.total_amount }
public fun merchant(checkout: &Checkout): address { checkout.merchant }
public fun num_participants(checkout: &Checkout): u8 { checkout.num_participants }
public fun deadline(checkout: &Checkout): u64 { checkout.deadline }
public fun status(checkout: &Checkout): u8 { checkout.status }
public fun paid_amount(checkout: &Checkout): u64 { balance::value(&checkout.paid_balance) }
public fun created_at(checkout: &Checkout): u64 { checkout.created_at }
public fun participants(checkout: &Checkout): &vector<address> { &checkout.participants }
public fun paid_bitmap(checkout: &Checkout): &vector<u8> { &checkout.paid_bitmap }

// === Internal helpers ===

fun emit_event_created(c: &Checkout) {
    event::emit(CheckoutCreated {
        checkout_id: object::id(c),
        merchant: c.merchant,
        total_amount: c.total_amount,
        share_amount: c.share_amount,
        num_participants: c.num_participants,
        deadline: c.deadline,
    })
}

fun emit_event_paid(c: &Checkout, participant: address, index: u8) {
    event::emit(SharePaid {
        checkout_id: object::id(c),
        participant,
        index,
        amount: c.share_amount,
    })
}

fun emit_event_complete(c: &Checkout, total: u64) {
    event::emit(CheckoutComplete {
        checkout_id: object::id(c),
        merchant: c.merchant,
        total_amount: total,
    })
}

fun emit_event_refunded(c: &Checkout, amount: u64) {
    event::emit(CheckoutRefunded {
        checkout_id: object::id(c),
        merchant: c.merchant,
        amount,
    })
}
