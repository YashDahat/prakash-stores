import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { useCart } from '@/cart';
import type { CartItem } from '@/cart';
import { useBranch } from '@/context/BranchContext';
import { orderService } from '@/services/orderService';
import { verifyPayment } from '@/services/paymentService';
import { loyaltyService } from '@/services/loyaltyService';
import { loadRazorpay, openRazorpay } from '@/lib/razorpay';
import type { CartLineInput, PlaceOrderRequest, QuoteResponse, OrderDto } from '@/types/order';
import type { OfferValidationResult } from '@/types/loyalty';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatINR, usePageMeta } from '@/lib/site';
import { CartWorkflowNotice } from '@/components/site/commerce';

/** Map a cart line to the server's price-free CartLineInput (itemType/itemId from metadata or composite id). */
function toLine(item: CartItem): CartLineInput {
  const md = (item.metadata ?? {}) as { itemType?: string; itemId?: number };
  let itemType = md.itemType;
  let itemId = md.itemId;
  if (!itemType || itemId == null) {
    const parts = String(item.id).split(':');
    if (parts.length === 2) {
      itemType = itemType ?? parts[0];
      itemId = itemId ?? Number(parts[1]);
    } else {
      itemType = itemType ?? 'PRODUCT';
      itemId = itemId ?? Number(item.id);
    }
  }
  return { itemType: String(itemType), itemId: Number(itemId), variantKey: item.variantKey ?? null, quantity: item.quantity };
}

const COIN_CONNECTOR = 'loyalty.coins';
const DISCOUNT_CONNECTOR = 'loyalty.discount';

/**
 * Prakash Stores checkout (replaces the foundation default): Click & Collect only — pick the counter
 * (Aundh Road or Khadki), pay now by UPI/card or pay at the counter, use coins or a code, then place the
 * order on the click-collect workflow and continue to the pickup tracker.
 */
export default function CheckoutPage() {
  usePageMeta('Checkout');
  const { cartItems, totals, clearCart } = useCart();
  const { branches, selectedBranchId, selectBranch } = useBranch();
  const navigate = useNavigate();
  const me = useQuery({ queryKey: ['loyalty-me'], queryFn: loyaltyService.getMe });

  const [payAtCounter, setPayAtCounter] = useState(false);
  const [useCoins, setUseCoins] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeResult, setCodeResult] = useState<OfferValidationResult | null>(null);
  const [applyingCode, setApplyingCode] = useState(false);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [placing, setPlacing] = useState(false);

  const lines = useMemo(() => cartItems.map(toLine), [cartItems]);
  const empty = cartItems.length === 0;
  const activeBranches = (branches ?? []).filter((b) => b.active);

  useEffect(() => {
    if (selectedBranchId == null && activeBranches.length > 0) selectBranch(activeBranches[0].id);
  }, [selectedBranchId, activeBranches, selectBranch]);

  // Pickup quote: surfaces the loyalty coin-redemption option for SELF_PICKUP too.
  useEffect(() => {
    if (empty) { setQuote(null); return; }
    let active = true;
    orderService.quote({ items: lines, fulfillmentType: 'SELF_PICKUP', branchId: selectedBranchId ?? undefined })
      .then((q) => { if (active) setQuote(q); })
      .catch(() => { if (active) setQuote(null); });
    return () => { active = false; };
  }, [lines, empty, selectedBranchId]);

  const coinOption = quote?.options.find((o) => o.connectorId === COIN_CONNECTOR) ?? null;
  const coinDiscount = useCoins && coinOption ? coinOption.amount : 0;
  const codeDiscount = codeResult?.valid ? -codeResult.amount : 0;
  const grandTotal = Math.max(0, totals.total + coinDiscount + codeDiscount);

  useEffect(() => { setCodeResult(null); }, [totals.total]);

  const applyCode = async () => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCode(true);
    try { setCodeResult(await loyaltyService.validateOffer(code, totals.total)); } finally { setApplyingCode(false); }
  };

  const done = (order: OrderDto, msg: string) => {
    clearCart();
    toast.success(msg);
    navigate(order.workflowCode === 'click-collect' ? `/collect/${order.id}?new=1` : `/orders/${order.id}`);
  };

  const placeOrder = async () => {
    const connectorSelections: Record<string, string> = {};
    if (useCoins && coinOption) connectorSelections[coinOption.connectorId] = coinOption.code;
    if (codeResult?.valid && codeResult.code) connectorSelections[DISCOUNT_CONNECTOR] = codeResult.code;
    const req: PlaceOrderRequest = {
      items: lines,
      fulfillmentType: 'SELF_PICKUP',
      paymentMode: payAtCounter ? 'PAY_AT_COUNTER' : 'ONLINE',
      connectorSelections,
      branchId: selectedBranchId ?? undefined,
    };
    setPlacing(true);
    try {
      const order = await orderService.place(req);
      if (order.payment) {
        if (order.payment.gatewayKeyId === 'demo_key') {
          await verifyPayment({ gatewayOrderId: order.payment.gatewayOrderId, gatewayPaymentId: `demo_pay_${order.payment.gatewayOrderId}`, signature: 'demo_signature' });
          done(order, 'Payment successful (demo mode)');
          return;
        }
        const ok = await loadRazorpay();
        if (!ok) { toast.error('Could not load the payment SDK'); navigate(`/collect/${order.id}`); return; }
        try {
          const result = await openRazorpay({
            keyId: order.payment.gatewayKeyId, orderId: order.payment.gatewayOrderId, amount: order.payment.amount,
            currency: order.payment.currency, name: 'Prakash Stores', description: order.orderNumber,
          });
          await verifyPayment({ gatewayOrderId: result.razorpay_order_id, gatewayPaymentId: result.razorpay_payment_id, signature: result.razorpay_signature });
          done(order, 'Payment successful');
        } catch {
          toast.message('Payment not completed. You can pay from your order page.');
          navigate(`/collect/${order.id}`);
        }
      } else {
        done(order, payAtCounter ? 'Order placed. Pay at the counter when you collect.' : 'Order placed');
      }
    } finally {
      setPlacing(false);
    }
  };

  if (empty) {
    return (
      <div className="page page--narrow">
        <div className="stitch-box rounded-sm p-6" data-testid="checkout-empty">
          <p className="font-semibold">Your bag is empty.</p>
          <p className="text-sm text-muted-foreground"><Link to="/shop" className="underline">Go to the shop</Link> or <Link to="/visit" className="underline">book a free visit</Link>.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--narrow space-y-8">
      <h1 className="t-h1">Checkout</h1>
      <CartWorkflowNotice />

      <section className="space-y-3" aria-labelledby="co-where">
        <h2 id="co-where" className="t-h3">1. Collect from</h2>
        <div role="radiogroup" aria-label="Pickup counter" className="grid gap-3 sm:grid-cols-2">
          {activeBranches.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={selectedBranchId === b.id} onClick={() => selectBranch(b.id)}
              className={`rounded-sm border-2 p-4 text-left ${selectedBranchId === b.id ? 'border-primary bg-secondary' : 'border-border bg-card'}`}>
              <span className="block font-semibold">{b.name}</span>
              <span className="block text-sm text-muted-foreground">{[b.addressLine, b.city].filter(Boolean).join(', ')}</span>
              {b.openingHours && <span className="block text-sm text-muted-foreground">{b.openingHours}</span>}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">After you place the order you can choose a pickup day and time.</p>
      </section>

      <section className="space-y-3" aria-labelledby="co-pay">
        <h2 id="co-pay" className="t-h3">2. How to pay</h2>
        <div role="radiogroup" aria-label="Payment" className="grid gap-3 sm:grid-cols-2">
          <button type="button" role="radio" aria-checked={!payAtCounter} onClick={() => setPayAtCounter(false)}
            className={`rounded-sm border-2 p-4 text-left ${!payAtCounter ? 'border-primary bg-secondary' : 'border-border bg-card'}`}>
            <span className="block font-semibold">Pay now · UPI</span>
            <span className="block text-sm text-muted-foreground">UPI apps, cards and wallets</span>
          </button>
          <button type="button" role="radio" aria-checked={payAtCounter} onClick={() => setPayAtCounter(true)}
            className={`rounded-sm border-2 p-4 text-left ${payAtCounter ? 'border-primary bg-secondary' : 'border-border bg-card'}`}>
            <span className="block font-semibold">Pay at the counter</span>
            <span className="block text-sm text-muted-foreground">Try it on first, pay only for what fits</span>
          </button>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="co-save">
        <h2 id="co-save" className="t-h3">3. Coins and codes</h2>
        {me.data && <p className="text-sm">Your balance: <strong>{me.data.coinBalance} coins</strong></p>}
        {coinOption ? (
          <label className="flex min-h-11 items-center justify-between gap-3 rounded-sm border bg-card p-3" htmlFor="use-coins">
            <span className="text-sm font-medium">{coinOption.label}{coinOption.detail ? <span className="text-muted-foreground"> · {coinOption.detail}</span> : null}</span>
            <input id="use-coins" data-testid="checkout-use-coins" type="checkbox" className="h-5 w-5" checked={useCoins} onChange={(e) => setUseCoins(e.target.checked)} />
          </label>
        ) : (
          <p className="text-sm text-muted-foreground">Coins you earn can be used here on your next order.</p>
        )}
        <Label htmlFor="offer-code">Discount code</Label>
        <div className="flex gap-2">
          <Input id="offer-code" data-testid="checkout-code-input" placeholder="Enter a code" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} className="h-11 uppercase" />
          <button type="button" className="btn-line" onClick={applyCode} disabled={applyingCode || !codeInput.trim()}>{applyingCode ? '…' : 'Apply'}</button>
        </div>
        {codeResult && <p role="status" className={`text-sm ${codeResult.valid ? '' : 'text-destructive'}`} data-testid="checkout-code-msg">{codeResult.message}</p>}
      </section>

      <section className="rounded-sm border bg-card p-4 text-sm" aria-labelledby="co-sum">
        <h2 id="co-sum" className="t-h3 mb-2">Summary</h2>
        {cartItems.map((item) => (
          <div key={`${item.id}:${item.variantKey ?? ''}`} className="flex justify-between gap-4 py-1">
            <span>{item.name} × {item.quantity}</span><span>{formatINR(item.unitPrice * item.quantity)}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t pt-2 text-muted-foreground"><span>Subtotal</span><span>{formatINR(totals.total)}</span></div>
        {coinDiscount < 0 && <div className="flex justify-between text-muted-foreground"><span>{coinOption?.label}</span><span>−{formatINR(Math.abs(coinDiscount))}</span></div>}
        {codeDiscount < 0 && <div className="flex justify-between text-muted-foreground"><span>Code {codeResult?.code}</span><span>−{formatINR(Math.abs(codeDiscount))}</span></div>}
        <div className="flex justify-between pt-1 text-base font-bold"><span>Total</span><span data-testid="checkout-total">{formatINR(grandTotal)}</span></div>
        <p className="mt-2 text-muted-foreground">No delivery or packing fees. Pickup is free.</p>
      </section>

      <button type="button" className="btn-saffron w-full" disabled={placing || selectedBranchId == null} data-testid="place-order" onClick={placeOrder}>
        {placing ? 'Placing…' : payAtCounter ? 'Reserve, pay at the counter' : `Pay ${formatINR(grandTotal)} by UPI`}
      </button>
      <p className="text-center text-sm text-muted-foreground">Questions? <Link to="/support" className="underline">Support</Link> · <a href="tel:+919371025731" className="underline">+91 93710 25731</a></p>
    </div>
  );
}
