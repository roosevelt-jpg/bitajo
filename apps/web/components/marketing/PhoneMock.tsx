/** Decorative product mock for the marketing hero — not interactive. */
export function PhoneMock() {
  return (
    <div className="mkt-phone" aria-hidden="true">
      <div className="mkt-phone-bezel">
        <div className="mkt-phone-notch" />
        <div className="mkt-phone-screen">
          <p className="mkt-phone-brand">Bitajo</p>
          <p className="mkt-phone-label">Available</p>
          <p className="mkt-phone-bal">₦ 482,150.00</p>
          <div className="mkt-phone-row">
            <span>GHS</span>
            <span>3,420.00</span>
          </div>
          <div className="mkt-phone-row">
            <span>USDT</span>
            <span>1,250.00</span>
          </div>
          <div className="mkt-phone-row">
            <span>BTC</span>
            <span>0.0184</span>
          </div>
          <div className="mkt-phone-actions">
            <span>Add</span>
            <span>Send</span>
            <span>Convert</span>
          </div>
        </div>
      </div>
    </div>
  );
}
