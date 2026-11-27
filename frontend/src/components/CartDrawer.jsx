import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { resolveImageSrc } from '../utils/image';
import './CartDrawer.css';

export default function CartDrawer() {
  const {
    items,
    isOpen,
    setIsOpen,
    updateQty,
    removeItem,
    totalPrice,
    rawTotal,
    savings,
    discountRate,
    totalItems,
  } = useCart();

  if (!isOpen) return null;

  return (
    <>
      <div className="cart-overlay" onClick={() => setIsOpen(false)} />
      <aside className="cart-drawer" aria-label="Shopping Bag">
        <div className="cart-drawer__header">
          <div className="flex items-baseline gap-3">
            <h3 className="cart-drawer__title">Your Selection</h3>
            <span className="cart-drawer__count">{totalItems} items</span>
          </div>
          <button
            type="button"
            aria-label="Close basket"
            className="cart-drawer__close"
            onClick={() => setIsOpen(false)}
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <p className="font-headline text-2xl text-[#D5A044] mb-2">Your ledger is empty</p>
            <p className="text-xs uppercase tracking-[0.16em] text-[#F3E6D2]/55">
              Select a brew, curation, or roast to begin.
            </p>
          </div>
        ) : (
          <>
            <div className="cart-drawer__items">
              {items.map((item) => {
                const key = item.cartKey || item.id;
                const price = Number(item.price) || 0;
                return (
                  <div key={key} className="cart-item">
                    <div className="cart-item__info">
                      {item.image && (
                        <div className="cart-item__img-wrapper">
                          <img
                            src={resolveImageSrc(item.image)}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            width="64"
                            height="64"
                            className="cart-item__img"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="cart-item__name">{item.name}</p>
                        <p className="cart-item__price tabular-nums">₹{price.toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="cart-item__controls">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => updateQty(key, item.qty - 1)}
                      >
                        −
                      </button>
                      <span className="tabular-nums">{item.qty}</span>
                      {item.type !== 'membership' && (
                        <button
                          type="button"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() => updateQty(key, item.qty + 1)}
                        >
                          +
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      className="cart-item__remove"
                      onClick={() => removeItem(key)}
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="cart-drawer__footer">
              <div className="flex justify-between text-xs uppercase tracking-[0.14em] text-[#F3E6D2]/65 mb-2">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{rawTotal.toLocaleString('en-IN')}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-xs uppercase tracking-[0.14em] text-[#D5A044] mb-3">
                  <span>Lineage Privilege ({Math.round(discountRate * 100)}%)</span>
                  <span className="tabular-nums">−₹{savings.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="cart-drawer__total">
                <span>Total Investment</span>
                <span className="cart-drawer__total-price tabular-nums">₹{totalPrice.toLocaleString('en-IN')}</span>
              </div>
              <p className="cart-drawer__delivery-note">
                Complimentary courier delivery on orders ₹600+ and gift curations.
              </p>
              <Link
                to="/checkout"
                className="cart-drawer__checkout"
                onClick={() => setIsOpen(false)}
              >
                Proceed to Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
