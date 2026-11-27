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
          <h3 className="cart-drawer__title">
            <span>🧺</span> Your Tokri
          </h3>
          <span className="cart-drawer__count">{totalItems} items</span>
          <button
            type="button"
            aria-label="Close basket"
            className="cart-drawer__close"
            onClick={() => setIsOpen(false)}
          >
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <span className="cart-drawer__empty-icon">🍂</span>
            <p>Your basket is empty</p>
            <p className="cart-drawer__empty-sub">Add some chai to get started!</p>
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
                      {item.image ? (
                        <div className="cart-item__img-wrapper">
                          <img
                            src={resolveImageSrc(item.image)}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            width="70"
                            height="70"
                            className="cart-item__img"
                          />
                        </div>
                      ) : (
                        <span className="cart-item__emoji">{item.emoji || '🍵'}</span>
                      )}
                      <div>
                        <p className="cart-item__name">{item.name}</p>
                        <p className="cart-item__price">₹{price.toLocaleString('en-IN')}</p>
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
                      <span>{item.qty}</span>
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
                      🗑
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="cart-drawer__footer">
              <div
                className="cart-drawer__subtotal"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.9rem',
                  color: 'rgba(255,255,255,0.6)',
                  marginBottom: '4px',
                }}
              >
                <span>Subtotal</span>
                <span>₹{rawTotal.toLocaleString('en-IN')}</span>
              </div>
              {savings > 0 && (
                <div
                  className="cart-drawer__discount"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.9rem',
                    color: '#F4C430',
                    fontWeight: 'bold',
                    marginBottom: '12px',
                  }}
                >
                  <span>Lineage Discount ({Math.round(discountRate * 100)}%)</span>
                  <span>−₹{savings.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="cart-drawer__total">
                <span>Total Investment</span>
                <span className="cart-drawer__total-price">₹{totalPrice.toLocaleString('en-IN')}</span>
              </div>
              <p className="cart-drawer__delivery-note">
                🌿 Complimentary delivery on orders ₹600+ & all Gift Hampers
              </p>
              <Link
                to="/checkout"
                className="btn btn-primary btn-lg cart-drawer__checkout"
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
